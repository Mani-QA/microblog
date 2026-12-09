# ManiG Blog — `blog.manig.dev`

Personal engineering blog for Manivannan Gajendran, built with an **"Editorial Terminal"** aesthetic on a single Cloudflare Worker. Public pages are server-side rendered HTML for instant first paint, full SEO metadata, and zero client hydration overhead, while the `/adminauthor` SPA is bundled via Cloudflare Workers Static Assets.

## Functional Features

- **Editorial Terminal Design System:**
  - Three-tier typography pairing `Newsreader` (editorial serif for brand wordmark, article titles, and long-form prose), `Inter` (UI sans for navigation, excerpts, controls, and `H2`/`H3` headings), and `JetBrains Mono` (technical mono for dates, reading time, tag pills, counts, and code blocks).
  - Dark Mode by default (`#111214` canvas, `#181A1F` surface, `#E5A93B` amber accent) with a persistent Light Mode toggle (`#FAFAF8` canvas, `#B45309` accent) initialized before paint via an inline `<head>` script to prevent FOUC.
  - Responsive sticky `56px` navigation bar (`Writing`, `Tags`, `Trending`), mobile sub-navigation bar, and `1px` bordered imagery across thumbnails and hero covers.
- **Canonical Tag Taxonomy & Redirects:**
  - Normalizes all tags on write (`POST /api/posts`, `PATCH /api/posts/:slug`, `POST /api/posts/import`), on query, and via D1 migration (`0002_normalize_tags.sql`) into lowercase hyphenated slugs (`ai-agents`, `multi-agent-systems`, `llm`) mapped to consistent display labels (`AI Agents`, `Multi-Agent Systems`, `LLMs`).
  - Serves `301` redirects from legacy mixed-case, spaced, or alias tag URLs (e.g., `/tags/AI%20Agents` → `/tags/ai-agents`) and `/tags/trending` → `/trending`.
- **Blog List (`/`):** Compact masthead, horizontally scrollable topic filter strip, featured lead card for the latest article, and paginated `PostRow` archive feed.
- **Tag Directory (`/tags`) & Single Tag Pages (`/tags/:slug`):**
  - Instant live client-side tag filtering (`Filter tags...`), `CORE TOPICS` summary cards for the top 6 topics, and `[Popular | A-Z]` sort toggle for all normalized tags.
  - Single tag pages display canonical topic titles, article counts, co-occurring `Related tags`, and `PostRow` items with the active tag highlighted.
- **Individual Article Page (`/:slug`):** Posts live at the site root. Old `/blog/<slug>`, `/posts/<slug>` and `/post/<slug>` URLs 301 to `/<slug>`.
  - Scroll-linked top reading progress bar, asymmetric two-column desktop layout (`680px` reading measure + `220px` sticky `ON THIS PAGE` TOC rail with `IntersectionObserver` active section highlighting), and mobile collapsible `<details>` TOC accordion.
  - Fenced code blocks with language headers and one-click `Copy` buttons, responsive table wrappers, closing Mastodon discussion callout, `Copy link` actions, `← Previous Post` / `Next Post →` links, and `RELATED WRITING` cards matched by shared tags.
- **Client-Side Search (`Cmd+K` / `Ctrl+K`):** Lightweight modal fetching `/search-index.json` to filter published articles by title or tag with keyboard navigation.
- **Feeds, SEO & Authoring:**
  - Server-rendered Open Graph, Twitter Card, JSON-LD (`Blog` / `BlogPosting`), canonical URLs, `/rss.xml`, `/sitemap.xml`, and `/robots.txt`.
  - Authenticated machine posting API (`/api/posts`, `/api/media`) with `BLOG_API_TOKEN`, R2-backed cover image storage (`/media/...`), CSV import/export, and the private `/adminauthor` React SPA (no public `Admin` footer link).

## User Guide

### Reading & Navigating (`https://blog.manig.dev`)
1. **Browse Writing (`/`):** Use the topic filter strip (`All` or top topics) below the masthead to jump to a subject, or scroll through the featured lead article and archive list.
2. **Explore Topics (`/tags`):** Type in `Filter tags...` to narrow down topics in real time, click a `CORE TOPICS` card, or toggle `[Popular | A-Z]` in the `ALL TAGS` section.
3. **Quick Search (`Cmd+K` / `Ctrl+K`):** Press `Cmd+K` (macOS) or `Ctrl+K` (Windows/Linux)—or click the search button in the header—to search articles by title or tag, then use `ArrowUp`/`ArrowDown` and `Enter` to navigate.
4. **Read Articles (`/:slug`):** On desktop (`>= 1024px`), use the sticky right-hand `ON THIS PAGE` rail to jump between sections or copy the article link; on mobile, expand `On this page` beneath the tag pills. Click `Copy` on any code block header to copy its contents.
5. **Switch Theme:** Click the Sun/Moon icon in the top-right header to toggle between Dark and Light modes; your preference is saved in `localStorage`.

### Local Development & Deployment
```bash
npm install
npm install --prefix client
cp .dev.vars.example .dev.vars   # set ADMIN_PASSWORD and BLOG_API_TOKEN

npx wrangler d1 migrations apply blog-db --local
npm run build
npm run dev
```

Verify and deploy to Cloudflare:
```bash
npm run typecheck
npm test
npx wrangler d1 migrations apply blog-db --remote
npm run deploy
```

## Architecture Information

- **Single-Worker Architecture:** One Cloudflare Worker (`microblog`) handles SSR HTML routes, JSON APIs, feeds, media streaming, and static assets (`client/dist`) using `run_worker_first` in `wrangler.toml`.
- **Database Schema (`blog-db` D1):**
  - `posts` table stores `id`, `slug` (unique), `title`, `content` (Markdown), `tags` (canonical comma-separated slugs), `category`, `image_url`, `excerpt`, `cover_image_url`, `cover_alt`, `author`, `draft` (`0` published / `1` hidden), `published_at`, `created_at`, and `updated_at`.
  - Indexed on `slug`, `category`, `created_at DESC`, and `(draft, published_at DESC, created_at DESC)`.
  - Migrations: `migrations/0001_post_seo_fields.sql` (SEO/draft columns + backfill) and `migrations/0002_normalize_tags.sql` (canonical tag slug normalization & synonym merging).
- **Data Flow:**
  1. Static assets (`/assets/*`, `/og-default.png`, `/favicon.svg`) are served directly by Cloudflare Static Assets.
  2. Public routes (`/`, `/tags`, `/tags/:slug`, `/trending`, `/category/:name`, `/:slug`, `/search-index.json`) query D1 via `src/posts.ts`, normalize/map tags via `src/tags.ts`, compile Markdown via `src/markdown.ts`, and return CSP-hardened SSR HTML from `src/render.ts`.
  3. Media uploads via `/api/posts` or `/api/media` validate magic bytes and store objects under `covers/<uuid>.<ext>` in R2 (`MEDIA`), served immutably from `/media/*`.
  4. `/adminauthor` serves `client/dist/index.html` via `env.ASSETS` and communicates with `/api/*` using the `admin_session` cookie.

## Tech Stack

- **Runtime & Edge Hosting:** Cloudflare Workers (`wrangler`)
- **Backend Framework:** Hono (`src/index.ts`)
- **Database:** Cloudflare D1 (`blog-db`, SQLite)
- **Object Storage:** Cloudflare R2 (`microblog-media`)
- **Markdown Rendering:** `marked` with custom heading ID extraction, fenced code wrappers, and sanitization (`src/markdown.ts`)
- **Frontend (Admin SPA):** React 18, React Router, Vite, TypeScript (`client/`)
- **Typography & Styling:** CSS Custom Properties, Google Fonts (`Newsreader`, `Inter`, `JetBrains Mono`)
- **Testing:** Vitest + `@cloudflare/vitest-plugin` (Miniflare)

## Pending Features and Roadmap

- **Full-Text Search Index:** Extend `/search-index.json` or add a D1 FTS5 virtual table for full-body snippet search beyond titles and tags.
- **Automated Syntax Highlighting:** Add build-time or lightweight token highlighting inside fenced `.code-block` containers while keeping bundle weight near zero.
- **Admin Tag Autocomplete:** Surface existing canonical tags and display labels inside `/adminauthor` (`client/src/AdminPage.tsx`) to guide manual tagging.
- **Image Optimization / Variants:** Generate responsive WebP thumbnails or Cloudflare Image Resizing variants for `PostRow` thumbnails and lead hero images.
- **Pagination Controls on Tag Archives:** Add cursor-based or numbered pagination beyond Next/Prev if tag archives grow past 100+ articles.
