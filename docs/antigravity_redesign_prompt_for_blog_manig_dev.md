# Task: Redesign `blog.manig.dev` ("Editorial Terminal" Design System)

## Objective
Redesign `blog.manig.dev` across the Blog List (`/`), Tag Directory (`/tags`), Single Tag Page (`/tags/:slug`), and Individual Article Page (`/blog/:slug`) for both desktop and mobile. Preserve the minimal literary authority of the blog while upgrading it to an **"Editorial Terminal"** aesthetic: serif headlines and long-form prose, clean sans-serif UI, monospace metadata, layered dark/light surfaces, normalized tag taxonomy, and modern technical reading tools.

Before making edits, inspect the existing repository structure (routing, templates/components, CSS/Tailwind setup, Markdown parser, and database/D1 queries) so all changes integrate cleanly with the current stack.

---

## 1. Critical Functional & Data Fixes (Do First)
1. **Normalize Tag Taxonomy:**
   - Currently, tags are duplicated by case and hyphenation (e.g., `#ai-agents`, `#AI Agents`, `#AI agents`).
   - Normalize all tags on write and query into canonical lowercase slugs (e.g., `ai-agents`) mapped to a single consistent display label (e.g., `AI Agents`).
   - Write a migration or normalization pass to merge existing duplicate tag counts and add `301` redirects from legacy mixed-case/spaced tag URLs (e.g., `/tags/AI%20Agents` -> `/tags/ai-agents`).
2. **Remove Public `Admin` Link:**
   - Remove the `Admin` link from the public footer across all templates.
3. **Fix Image Contrast on Dark Canvas:**
   - Every post thumbnail and hero image must have a `1px solid` subtle border (`rgba(255,255,255,0.08)` in dark mode / `var(--border-subtle)`) and `rounded-md` corners so dark illustrations never bleed into the background.

---

## 2. Design System & Theme Tokens

### Typography (3-Tier System)
Load and configure the following Google Fonts (Latin subset, `display=swap`):
- **Editorial Serif:** `Newsreader` (fallback: `Georgia, Cambria, serif`) — Site wordmark, tagline, article `H1`, and long-form article body prose.
- **UI Sans:** `Inter` (fallback: `-apple-system, BlinkMacSystemFont, sans-serif`) — Navigation, excerpts, buttons, search inputs, and in-article `H2`/`H3` headings.
- **Technical Mono:** `JetBrains Mono` (fallback: `ui-monospace, SFMono-Regular, monospace`) — Dates (`DEC 06, 2026`), read time (`4 MIN READ`), tag pills, post counts, and code blocks.

### Color Palette (WCAG 2.2 AA Compliant)
Default to Dark Mode (`class="dark"` on `<html>`), with Light Mode toggle persisted in `localStorage` and initialized via an inline head script to prevent FOUC.

```css
@import "tailwindcss";

@theme {
  --font-serif: "Newsreader", Georgia, Cambria, serif;
  --font-sans: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  --color-bg-page: var(--bg-page);
  --color-bg-surface: var(--bg-surface);
  --color-bg-hover: var(--bg-hover);
  --color-border-subtle: var(--border-subtle);
  --color-text-primary: var(--text-primary);
  --color-text-body: var(--text-body);
  --color-text-muted: var(--text-muted);
  --color-accent: var(--accent);
}

:root {
  --bg-page: #FAFAF8;
  --bg-surface: #F2F1EC;
  --bg-hover: #E8E6DF;
  --border-subtle: #E2E0D8;
  --text-primary: #16181D;
  --text-body: #2E323B;
  --text-muted: #636975;
  --accent: #B45309;
}

.dark {
  --bg-page: #111214;
  --bg-surface: #181A1F;
  --bg-hover: #20232A;
  --border-subtle: #262932;
  --text-primary: #ECEEF2;
  --text-body: #C9CDD6;
  --text-muted: #8B92A0;
  --accent: #E5A93B;
}
```

---

## 3. Global Shared Components

### A. Sticky Header (`56px` height)
- **Style:** `sticky top-0 z-40 h-14 bg-bg-page/85 backdrop-blur-md border-b border-border-subtle`. Remove all default browser underlines from navigation links.
- **Desktop Layout:**
  - **Left:** `ManiG Blog` in `font-serif text-xl font-semibold text-text-primary`.
  - **Center-Right:** 3 primary links (`Writing`, `Tags`, `Trending`) in `font-sans text-sm`. Only the active route displays a `2px` bottom border in `var(--accent)` and `text-text-primary`.
  - **Far Right:** Search trigger button (`Cmd+K` pill badge that opens a lightweight client-side search modal filtering posts by title/tag) + icon-only Sun/Moon theme toggle button.
- **Mobile Layout (`< 768px`):**
  - Top row: `ManiG Blog` left; Search icon and Theme toggle icon right.
  - Secondary compact sub-bar directly underneath with the 3 evenly spaced links (`Writing`, `Tags`, `Trending`) and the `2px` active amber underline (no hamburger menu needed).

### B. Clean Footer
- Two-column flex layout on desktop (stacked on mobile), separated by `border-t border-border-subtle mt-16 py-8`.
- **Left:** Copyright & author name (`Manivannan Gajendran`).
- **Right:** `RSS`, `Sitemap`, `Mastodon`, and `manig.dev` links in `text-sm text-text-muted hover:text-text-primary`. **Do not include `Admin`.**

### C. Reusable `PostRow` Component
Used on the Blog List (below the lead post) and on Single Tag pages:
- **Desktop:** Left-aligned text (`flex-1`) + right-aligned `16:10` thumbnail (`w-[180px] h-[112px] object-cover rounded-md border border-border-subtle shrink-0`).
  - Top meta line: `DEC 05, 2026 • 5 MIN READ` (`font-mono text-xs text-text-muted uppercase`).
  - Headline: `font-serif text-xl font-semibold text-text-primary group-hover:text-accent transition-colors`.
  - Excerpt: `font-sans text-sm text-text-body line-clamp-2 mt-1.5`.
  - Tags: Max **3** monospace pills (`bg-bg-surface border border-border-subtle px-2 py-0.5 rounded text-xs font-mono text-text-muted`). If more than 3 tags exist, show a `+N` muted pill.
- **Mobile (`< 768px`):** Compact horizontal row with text left and an `88px x 88px` square cropped thumbnail right (or hide thumbnails below `< 480px` if text gets cramped). Ensure minimum `44px` tap targets for interactive elements.

---

## 4. Page-by-Page Specifications

### Page 1: Blog List (`/`)
- **Container:** `max-w-[960px] mx-auto px-4 md:px-6`.
- **Compact Masthead:**
  - Single-line italic serif tagline: *"Of the Agents, By the Agents, For the Agents."* (`text-base md:text-lg italic font-serif text-text-primary`).
  - One-line plain-English subtitle below: `Notes on AI agents, orchestration, evals, and production infrastructure.` (`text-sm font-sans text-text-muted`).
- **Topic Filter Strip:**
  - Horizontal row of filter pills (`All`, plus top 5–6 normalized topics).
  - Active pill gets `border-accent text-accent bg-accent/10`.
  - On mobile: `overflow-x-auto no-scrollbar flex-nowrap` with `min-h-[36px]` tap targets.
- **Featured Lead Post (Latest Article):**
  - Wrapped in a subtle card (`bg-bg-surface/60 border border-border-subtle rounded-xl p-5 md:p-6`).
  - **Desktop:** 2-column split (`grid-cols-1 md:grid-cols-[45%_1fr] gap-6 items-center`). Left: `16:10` bordered hero image. Right: `LATEST • DEC 06, 2026 • 4 MIN READ` monospace kicker, `28px` serif title, 2–3 line sans excerpt, and up to 3 monospace tag pills.
  - **Mobile:** Stacked vertically (full-width `16:9` bordered image on top, metadata/title/excerpt/tags below).
- **Archive Feed:**
  - Vertical list of `PostRow` items separated by `divide-y divide-border-subtle`.

### Page 2: Tag Directory (`/tags`)
- **Container:** `max-w-[960px] mx-auto px-4 md:px-6`.
- **Header Row:**
  - Left: Serif `H1` (`Topics & Tags`) + subtitle (`{totalPosts} articles across {totalTags} normalized topics.`).
  - Right (full-width below `H1` on mobile): Live instant-filter input (`Filter tags...`) styled with `bg-bg-surface border border-border-subtle rounded-full px-4 py-2 text-sm`.
- **Core Topics Section:**
  - Monospace kicker: `CORE TOPICS`.
  - Top 6 tags by post count rendered as bordered surface cards (`grid-cols-1 md:grid-cols-3 gap-4`).
  - Each card shows: Serif topic title left, amber-tinted monospace count badge right (`bg-accent/15 text-accent border border-accent/30 px-2 py-0.5 rounded font-mono text-xs`), and a concise 1-line description below.
- **All Tags Section:**
  - Header row with `ALL TAGS` kicker left and a `[Popular | A-Z]` sort toggle right.
  - Flex-wrapped pill index (`gap-2.5`) where each pill shows `{tag-slug}` and `{count}` in `font-mono text-xs` with `min-h-[36px]` tap targets on mobile.

### Page 3: Single Tag Page (`/tags/:slug`)
- **Container:** `max-w-[960px] mx-auto px-4 md:px-6`.
- **Header Block:**
  - Monospace breadcrumb: `Writing / Tags`.
  - Serif `H1` (`{Tag Display Name}`) + monospace count (`{N} articles`).
  - `Related tags` horizontal strip (computed from co-occurring tags on matching posts; horizontally scrollable on mobile).
- **Article List:**
  - Render matching posts using `PostRow`, highlighting the active tag pill on each card with `border-accent/50 text-accent`.

### Page 4: Individual Article Page (`/blog/:slug`)
- **Reading Progress Bar:**
  - Fixed `2px` bar pinned to the very top of the viewport (`top-0 left-0 z-50 bg-accent`) updated smoothly on scroll.
- **Desktop Layout (`>= 1024px`):**
  - Container `max-w-[1120px] mx-auto px-6`.
  - Two-column asymmetric grid: `grid-cols-1 lg:grid-cols-[minmax(0,680px)_220px] justify-center gap-14`.
  - **Left Column (`680px` / `~68ch` reading measure):**
    - Breadcrumb: `← All writing / {Primary Tag}` (amber link).
    - Title: Serif `H1` (`clamp(1.75rem, 4vw, 2.5rem)`, `leading-[1.15]`, `tracking-tight`).
    - Meta row: `DEC 06, 2026 • MANI G • 3 MIN READ` (`font-mono text-xs text-text-muted`).
    - Tag pills row (`flex flex-wrap gap-2`).
    - Optional Hero Image (`16:9`, `rounded-lg border border-border-subtle`).
    - **Prose Styling:**
      - Body text: `font-serif text-[18px] md:text-[19px] leading-[1.7] md:leading-[1.75] text-text-body`.
      - `H2`/`H3`: `font-sans font-semibold text-text-primary scroll-mt-24` with auto-generated anchor `id`s.
      - Inline links: `underline underline-offset-4 decoration-border-subtle hover:decoration-accent hover:text-accent`.
      - Fenced Code Blocks: `#181A1F` (`bg-bg-surface`) container with `border border-border-subtle rounded-lg overflow-hidden`, a top bar showing the language label left and a working one-click `Copy` button right, and horizontally scrollable `<pre><code>` body (`overflow-x-auto`).
      - Blockquotes / Callouts: `border-l-[3px] border-accent bg-bg-surface/50 px-4 py-3 rounded-r-md`.
    - **Closing Discussion Prompt & Footer Nav:**
      - Subtle surface callout box for discussion / `Reply on Mastodon` + `Copy link`.
      - `← Previous Post` and `Next Post →` navigation links.
      - `RELATED WRITING`: 3 compact text cards matched by shared canonical tags.
  - **Right Column (`220px` Sticky TOC Rail):**
    - `hidden lg:block sticky top-24 self-start`.
    - Extracts `H2` (and optionally `H3`) headings from the article Markdown. Hide entirely if fewer than 2 headings exist.
    - Heading: `ON THIS PAGE` (`font-mono text-xs text-text-muted tracking-wider`).
    - Use `IntersectionObserver` to highlight the currently visible section with `text-accent border-l-2 border-accent pl-3`.
    - Below TOC: Divider + quick `Copy link` and `RSS` action links.
- **Mobile Layout (`< 1024px`):**
  - Replace the right TOC rail with a native `<details>` accordion (`On this page`) placed directly below the tag pills, collapsed by default so the opening paragraph starts above the fold.
  - Ensure wide code blocks and tables scroll inside their own container (`overflow-x-auto`) with zero page-level horizontal overflow.

---

## 5. Implementation & Verification Checklist
1. Implement the tag normalization logic and 301 redirects first.
2. Apply the CSS theme variables, Google Fonts, and dark/light mode persistence script.
3. Build the shared Header, Search Modal (`Cmd+K`), Footer (without `Admin`), and `PostRow` components.
4. Update `/`, `/tags`, `/tags/:slug`, and `/blog/:slug` to match the specs above.
5. Verify in the browser across `375px` (mobile), `768px` (tablet), and `1440px` (desktop) in both Dark and Light modes:
   - No horizontal scrollbar on mobile.
   - All images have crisp 1px borders.
   - Code block `Copy` button and `Cmd+K` search modal work.
   - Desktop sticky TOC highlights active headings on scroll; mobile `<details>` TOC expands/collapses cleanly.