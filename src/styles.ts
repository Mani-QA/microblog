export const EDITORIAL_CSS = `
:root {
  color-scheme: light;
  --font-serif: "Newsreader", Georgia, Cambria, serif;
  --font-sans: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
  --container-max: 1380px;

  --bg-page: #F3F1EB;
  --bg-card: #FFFFFF;
  --bg-surface: #EAE6DC;
  --bg-hover: #DFDACE;
  --bg-footer: #EAE6DC;
  --border-subtle: #D8D3C8;
  --border-strong: #C2BCB0;
  --border-image: rgba(17, 19, 24, 0.16);
  --text-primary: #111318;
  --text-body: #252932;
  --text-muted: #525866;
  --accent: #A14507;
  --accent-soft: rgba(161, 69, 7, 0.12);
  --accent-border: rgba(161, 69, 7, 0.45);
  --header-bg: rgba(255, 255, 255, 0.92);
  --ambient-top: rgba(161, 69, 7, 0.05);
  --shadow-card: 0 1px 2px rgba(17, 19, 24, 0.06), 0 4px 12px rgba(17, 19, 24, 0.04);
  --shadow-xs: 0 1px 1px rgba(17, 19, 24, 0.04);
  --code-bg: #181A1F;
  --code-header-bg: #20232B;
  --code-border: #2C303B;
  --code-text: #ECEEF2;
  --code-muted: #9BA2B0;
}

.dark {
  color-scheme: dark;
  --bg-page: #111214;
  --bg-card: #16181D;
  --bg-surface: #1D2027;
  --bg-hover: #252933;
  --bg-footer: rgba(22, 24, 29, 0.7);
  --border-subtle: #262932;
  --border-strong: #353A47;
  --border-image: rgba(255, 255, 255, 0.09);
  --text-primary: #ECEEF2;
  --text-body: #C9CDD6;
  --text-muted: #8B92A0;
  --accent: #E5A93B;
  --accent-soft: rgba(229, 169, 59, 0.12);
  --accent-border: rgba(229, 169, 59, 0.38);
  --header-bg: rgba(17, 18, 20, 0.88);
  --ambient-top: rgba(229, 169, 59, 0.055);
  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.28);
  --shadow-xs: none;
  --code-bg: #181A1F;
  --code-header-bg: #1D2027;
  --code-border: #262932;
  --code-text: #ECEEF2;
  --code-muted: #8B92A0;
}

*, *::before, *::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  overflow-x: clip;
}

body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-page);
  background-image: radial-gradient(ellipse 80% 340px at 50% -140px, var(--ambient-top), transparent);
  background-repeat: no-repeat;
  color: var(--text-body);
  font-family: var(--font-sans);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overflow-x: clip;
}

a {
  color: inherit;
  text-decoration: none;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.skip-link {
  position: absolute;
  left: 0.75rem;
  top: -4rem;
  background: var(--text-primary);
  color: var(--bg-page);
  padding: 0.5rem 0.85rem;
  border-radius: 0.375rem;
  z-index: 60;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 500;
}

.skip-link:focus {
  top: 0.75rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Reading Progress Bar */
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  width: 0%;
  height: 2px;
  background: var(--accent);
  z-index: 50;
  pointer-events: none;
  transition: width 80ms linear;
}

/* Sticky Header */
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--header-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-xs);
}

.header-inner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 0 1rem;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.brand-wordmark {
  font-family: var(--font-serif);
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--text-primary);
  white-space: nowrap;
  flex-shrink: 0;
}

.brand-wordmark:hover {
  color: var(--accent);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.nav-desktop {
  display: none;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 150ms ease;
}

.nav-link:hover {
  color: var(--text-primary);
}

.nav-link.is-active {
  color: var(--text-primary);
}

.nav-link.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--accent);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.search-trigger-desktop {
  display: none;
}

.icon-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease;
}

.icon-btn:hover {
  color: var(--text-primary);
  background: var(--bg-surface);
  border-color: var(--border-subtle);
}

.nav-mobile {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--border-subtle);
}

.nav-mobile .nav-link {
  min-height: 44px;
  font-size: 0.875rem;
}

.nav-mobile .nav-link.is-active::after {
  left: 20%;
  right: 20%;
}

/* Theme toggle icon visibility */
.icon-sun { display: none; }
.icon-moon { display: block; }
.dark .icon-sun { display: block; }
.dark .icon-moon { display: none; }

@media (min-width: 768px) {
  .header-inner {
    padding: 0 1.5rem;
  }

  .header-right {
    gap: 1.75rem;
  }

  .nav-desktop {
    display: flex;
    align-items: stretch;
    gap: 1.5rem;
    height: 56px;
  }

  .nav-desktop .nav-link {
    height: 56px;
    padding: 0 0.125rem;
  }

  .nav-mobile {
    display: none;
  }

  .search-trigger-mobile {
    display: none;
  }

  .search-trigger-desktop {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    height: 32px;
    padding: 0 0.625rem;
    border-radius: 0.375rem;
    border: 1px solid var(--border-strong);
    background: var(--bg-card);
    box-shadow: var(--shadow-xs);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    cursor: pointer;
    transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
  }

  .search-trigger-desktop:hover {
    color: var(--text-primary);
    background: var(--bg-hover);
    border-color: var(--accent-border);
  }

  .icon-btn {
    width: 34px;
    height: 34px;
  }
}

/* Page Containers */
.page-main {
  flex: 1 0 auto;
  width: 100%;
}

.container-list {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 2rem 1rem 0;
}

.container-article {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 1.75rem 1rem 0;
}

@media (min-width: 768px) {
  .container-list {
    padding: 2.5rem 1.5rem 0;
  }

  .container-article {
    padding: 2.5rem 1.5rem 0;
  }
}

@media (min-width: 1280px) {
  .header-inner {
    padding: 0 2rem;
  }

  .container-list {
    padding: 2.5rem 2rem 0;
  }

  .container-article {
    padding: 2.75rem 2rem 0;
  }
}

/* Masthead (Home) */
.masthead {
  text-align: left;
  padding-bottom: 1.25rem;
}

.masthead-stats {
  display: none;
}

@media (min-width: 768px) {
  .masthead {
    text-align: center;
    padding-bottom: 1.5rem;
  }
}

@media (min-width: 1024px) {
  .masthead-bar {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 2rem;
    text-align: left;
    padding-bottom: 1.25rem;
    border-bottom: 1px solid var(--border-subtle);
  }

  .masthead-stats {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    letter-spacing: 0.04em;
    color: var(--text-muted);
    white-space: nowrap;
    flex-shrink: 0;
  }
}

.masthead-tagline {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 1.125rem;
  line-height: 1.45;
  color: var(--text-primary);
}

@media (min-width: 768px) {
  .masthead-tagline {
    font-size: 1.25rem;
  }
}

.masthead-subtitle {
  margin: 0.4rem 0 0;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: var(--text-muted);
}

/* Topic Filter Strip */
.topic-strip {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 0.25rem 0 1.5rem;
}

.topic-strip::-webkit-scrollbar {
  display: none;
}

@media (min-width: 768px) {
  .topic-strip {
    justify-content: center;
    flex-wrap: wrap;
    overflow-x: visible;
    padding-bottom: 1.75rem;
  }
}

@media (min-width: 1024px) {
  .topic-strip {
    justify-content: flex-start;
    padding-top: 1.15rem;
    padding-bottom: 1.5rem;
  }
}

.topic-pill {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0.375rem 0.85rem;
  border-radius: 9999px;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  color: var(--text-body);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}

.topic-pill:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.topic-pill.is-active {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

/* Broadsheet Hero & Featured Lead Card */
.hero-broadsheet {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
  margin-bottom: 2rem;
}

@media (min-width: 1100px) {
  .hero-broadsheet {
    grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.95fr);
    gap: 1.5rem;
    align-items: stretch;
    margin-bottom: 2.5rem;
  }

  .hero-broadsheet.single-col {
    grid-template-columns: 1fr;
  }
}

.lead-card {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
  padding: 1.25rem;
  margin-bottom: 0;
  border-radius: 0.75rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
  transition: border-color 150ms ease;
}

.hero-briefs {
  display: flex;
  flex-direction: column;
  padding: 1.25rem 1.35rem;
  border-radius: 0.75rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
}

.briefs-list {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  justify-content: space-between;
  margin-top: 0.5rem;
}

.brief-item {
  display: flex;
  align-items: flex-start;
  gap: 0.85rem;
  padding: 0.85rem 0;
  border-bottom: 1px solid var(--border-subtle);
}

.brief-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.brief-num {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--accent);
  padding-top: 0.15rem;
  flex-shrink: 0;
}

.brief-body {
  min-width: 0;
  flex: 1;
}

.brief-title {
  margin: 0.25rem 0 0;
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  font-weight: 600;
  line-height: 1.28;
  color: var(--text-primary);
}

.brief-title a {
  transition: color 150ms ease;
}

.brief-title a:hover {
  color: var(--accent);
}

.brief-item .tag-pills {
  margin-top: 0.55rem;
}

/* Home Stream + Editorial Sidebar */
.home-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2.25rem;
}

@media (min-width: 1100px) {
  .home-grid {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 2.75rem;
    align-items: start;
  }
}

.home-stream {
  min-width: 0;
}

.archive-kicker {
  margin-bottom: 0.75rem;
}

.editorial-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

@media (min-width: 1100px) {
  .editorial-sidebar {
    position: sticky;
    top: 5.25rem;
    align-self: start;
  }
}

.sidebar-panel {
  padding: 1.15rem 1.25rem;
  border-radius: 0.625rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
}

.topic-bar-list,
.category-list {
  list-style: none;
  margin: 0.85rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.topic-bar-row {
  display: block;
}

.topic-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.topic-bar-name {
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  color: var(--text-body);
  transition: color 150ms ease;
}

.topic-bar-row:hover .topic-bar-name {
  color: var(--accent);
}

.topic-bar-count {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
}

.topic-bar-track {
  display: block;
  height: 4px;
  border-radius: 9999px;
  background: var(--bg-surface);
  margin-top: 0.32rem;
  overflow: hidden;
}

.topic-bar-fill {
  display: block;
  height: 100%;
  border-radius: 9999px;
  background: var(--accent);
}

.category-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.32rem 0.5rem;
  margin: 0 -0.5rem;
  border-radius: 0.375rem;
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  color: var(--text-body);
  transition: background-color 150ms ease, color 150ms ease;
}

.category-row:hover {
  background: var(--bg-hover);
  color: var(--accent);
}

.sidebar-more-link {
  display: inline-block;
  margin-top: 0.9rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--accent);
}

.sidebar-more-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.sidebar-topic-title {
  margin: 0.5rem 0 0;
  font-family: var(--font-serif);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sidebar-copy {
  margin: 0.6rem 0 0;
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  line-height: 1.55;
  color: var(--text-muted);
}

.sidebar-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.85rem;
}

.sidebar-btn {
  width: 100%;
  justify-content: flex-start;
}

.lead-card:hover {
  border-color: var(--accent-border);
}

@media (min-width: 768px) {
  .lead-card {
    grid-template-columns: 45% 1fr;
    gap: 1.75rem;
    align-items: center;
    padding: 1.5rem;
  }

  .lead-card.no-media {
    grid-template-columns: 1fr;
  }
}

.lead-media {
  display: block;
  overflow: hidden;
  border-radius: 0.375rem;
  border: 1px solid var(--border-image);
  background: var(--bg-surface);
}

.lead-media img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

@media (min-width: 768px) {
  .lead-media img {
    aspect-ratio: 16 / 10;
  }
}

.lead-content {
  min-width: 0;
}

@media (min-width: 1100px) {
  .hero-broadsheet:not(.single-col) .lead-card {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
    padding: 1.35rem;
    align-items: stretch;
  }

  .hero-broadsheet:not(.single-col) .lead-media {
    flex: 1 1 0;
    min-height: 240px;
  }

  .hero-broadsheet:not(.single-col) .lead-media img {
    width: 100%;
    height: 100%;
    aspect-ratio: auto;
    object-fit: cover;
  }

  .hero-broadsheet:not(.single-col) .lead-content {
    flex-shrink: 0;
  }
}

.meta-kicker {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1.4;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.meta-kicker .kicker-highlight {
  color: var(--accent);
  font-weight: 500;
}

.slop-rating-badge {
  color: var(--accent);
  font-weight: 500;
}

.lead-title {
  margin: 0.5rem 0 0;
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

@media (min-width: 768px) {
  .lead-title {
    font-size: 1.75rem;
  }
}

@media (min-width: 1280px) {
  .lead-title {
    font-size: 1.875rem;
  }
}

.lead-title a {
  transition: color 150ms ease;
}

.lead-title a:hover {
  color: var(--accent);
}

.lead-excerpt {
  margin: 0.65rem 0 0;
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--text-body);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Monospace Tag Pills */
.tag-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.85rem;
}

.tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 28px;
  padding: 0.18rem 0.55rem;
  border-radius: 0.25rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-body);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1.2;
  white-space: nowrap;
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}

a.tag-pill:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
  border-color: var(--accent-border);
}

.tag-pill.is-active {
  border-color: var(--accent-border);
  color: var(--accent);
  background: var(--accent-soft);
}

.tag-pill-more {
  color: var(--text-muted);
  cursor: default;
}

@media (max-width: 767px) {
  .tag-pill {
    min-height: 32px;
    padding: 0.25rem 0.6rem;
  }
}

/* PostRow Archive Feed */
.post-feed {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--border-subtle);
}

.post-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.35rem 0;
  border-bottom: 1px solid var(--border-subtle);
}

.post-row-body {
  flex: 1 1 auto;
  min-width: 0;
}

.post-row-title {
  margin: 0.35rem 0 0;
  font-family: var(--font-serif);
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.28;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}

@media (min-width: 768px) {
  .post-row {
    gap: 1.75rem;
    padding: 1.5rem 0;
    align-items: center;
  }

  .post-row-title {
    font-size: 1.3125rem;
  }
}

.post-row-title a {
  display: inline-block;
  transition: color 150ms ease;
}

.post-row:hover .post-row-title a,
.post-row-title a:hover {
  color: var(--accent);
}

.post-row-excerpt {
  margin: 0.45rem 0 0;
  max-width: 66ch;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--text-body);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-row-thumb {
  display: block;
  flex-shrink: 0;
  width: 88px;
  height: 88px;
  border-radius: 0.375rem;
  border: 1px solid var(--border-image);
  overflow: hidden;
  background: var(--bg-surface);
  margin-top: 0.25rem;
}

.post-row-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@media (max-width: 420px) {
  .post-row-thumb {
    width: 72px;
    height: 72px;
  }
}

@media (min-width: 768px) {
  .post-row-thumb {
    width: 180px;
    height: 112px;
    margin-top: 0;
  }
}

@media (min-width: 1100px) {
  .post-row {
    gap: 2rem;
  }

  .post-row-excerpt {
    max-width: none;
    font-size: 0.9375rem;
    line-height: 1.6;
  }

  .post-row-thumb {
    width: 240px;
    height: 150px;
  }
}

/* Pagination */
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 2rem;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.pager-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 0.85rem;
  border-radius: 0.375rem;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  color: var(--text-primary);
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}

.pager-link:hover {
  border-color: var(--accent-border);
  color: var(--accent);
  background: var(--bg-hover);
}

/* Tag Directory (/tags) */
.tags-header {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding-bottom: 1.75rem;
}

@media (min-width: 768px) {
  .tags-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.page-h1 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(1.85rem, 4vw, 2.5rem);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--text-primary);
}

.page-subtitle {
  margin: 0.4rem 0 0;
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  color: var(--text-muted);
}

.filter-input-wrap {
  width: 100%;
}

@media (min-width: 768px) {
  .filter-input-wrap {
    width: 260px;
    flex-shrink: 0;
  }
}

.filter-input {
  width: 100%;
  min-height: 40px;
  padding: 0.5rem 1rem;
  border-radius: 9999px;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  transition: border-color 150ms ease;
}

.filter-input::placeholder {
  color: var(--text-muted);
}

.filter-input:focus {
  outline: none;
  border-color: var(--accent);
}

.section-kicker {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.core-topics-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  margin-top: 0.85rem;
}

@media (min-width: 768px) {
  .core-topics-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.topic-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 1.15rem 1.25rem;
  border-radius: 0.625rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
  transition: border-color 150ms ease, background-color 150ms ease;
}

.topic-card:hover {
  background: var(--bg-hover);
  border-color: var(--accent-border);
}

.topic-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.topic-card-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--text-primary);
}

.topic-card:hover .topic-card-title {
  color: var(--accent);
}

.topic-count-badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.15rem 0.5rem;
  border-radius: 0.25rem;
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
}

.topic-card-desc {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  line-height: 1.45;
  color: var(--text-muted);
}

.all-tags-section {
  margin-top: 2.25rem;
  padding-top: 1.75rem;
  border-top: 1px solid var(--border-subtle);
}

.all-tags-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.sort-toggle {
  display: inline-flex;
  align-items: center;
  border-radius: 0.375rem;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  padding: 2px;
}

.sort-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  padding: 0.3rem 0.6rem;
  border-radius: 0.25rem;
  cursor: pointer;
  transition: color 150ms ease, background-color 150ms ease;
}

.sort-btn.is-active {
  background: var(--accent-soft);
  color: var(--accent);
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}

.tag-cloud-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 36px;
  padding: 0.35rem 0.75rem;
  border-radius: 9999px;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-body);
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}

.tag-cloud-pill:hover {
  background: var(--bg-hover);
  border-color: var(--accent-border);
  color: var(--accent);
}

.tag-cloud-count {
  color: var(--text-muted);
}

/* Single Tag & Filter Page Header */
.breadcrumb {
  margin: 0 0 0.75rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.breadcrumb-accent {
  color: var(--accent);
}

.breadcrumb a:hover {
  color: var(--accent);
}

.tag-page-header {
  padding-bottom: 1.5rem;
}

.tag-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.85rem;
}

.tag-count-mono {
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.related-tags-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1.15rem;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 0.25rem;
}

.related-tags-row::-webkit-scrollbar {
  display: none;
}

@media (min-width: 1100px) {
  .related-tags-mobile {
    display: none;
  }
}

.related-tags-label {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
  margin-right: 0.25rem;
}

/* Individual Article Page (/blog/:slug) */
.article-layout {
  display: grid;
  grid-template-columns: minmax(0, 680px);
  justify-content: center;
}

.article-rail-left,
.article-rail-spacer {
  display: none;
}

@media (min-width: 1024px) {
  .article-layout.has-toc {
    grid-template-columns: minmax(0, 680px) 220px;
    gap: 3.5rem;
    align-items: start;
  }
}

@media (min-width: 1360px) {
  .article-layout,
  .article-layout.has-toc {
    grid-template-columns: 220px minmax(0, 720px) 240px;
    gap: 3.5rem;
    align-items: start;
    justify-content: center;
  }

  .article-rail-left,
  .article-rail-spacer {
    display: block;
  }

  .article-rail-left {
    position: sticky;
    top: 6rem;
    align-self: start;
  }
}

.rail-back-link {
  display: inline-block;
  margin-bottom: 1.25rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--accent);
}

.rail-back-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.rail-meta-list {
  margin: 0;
  padding: 1rem 0;
  border-top: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.rail-meta-item dt {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.rail-meta-item dd {
  margin: 0.15rem 0 0;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: var(--text-primary);
}

.rail-progress-box {
  padding: 1rem 0 0;
}

.rail-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.rail-progress-track {
  margin-top: 0.45rem;
  height: 4px;
  border-radius: 9999px;
  background: var(--bg-surface);
  overflow: hidden;
}

.rail-progress-fill {
  display: block;
  height: 100%;
  width: 0%;
  background: var(--accent);
  transition: width 80ms linear;
}

.article-column {
  min-width: 0;
}

.article-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--text-primary);
}

.article-meta {
  margin: 0.9rem 0 0;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.article-hero {
  margin: 1.5rem 0 0;
  border-radius: 0.5rem;
  border: 1px solid var(--border-image);
  overflow: hidden;
  background: var(--bg-surface);
}

.article-hero img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

/* Mobile TOC Accordion (< 1024px) */
.mobile-toc {
  margin-top: 1.25rem;
  border: 1px solid var(--border-subtle);
  border-radius: 0.5rem;
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
}

@media (min-width: 1024px) {
  .mobile-toc {
    display: none;
  }
}

.mobile-toc summary {
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 0.65rem 1rem;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-primary);
  cursor: pointer;
}

.mobile-toc summary::-webkit-details-marker {
  display: none;
}

.mobile-toc[open] summary svg {
  transform: rotate(180deg);
}

.mobile-toc summary svg {
  transition: transform 150ms ease;
  color: var(--text-muted);
}

.mobile-toc-list {
  margin: 0;
  padding: 0.25rem 1rem 0.85rem;
  list-style: none;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.mobile-toc-list a {
  display: flex;
  align-items: center;
  min-height: 36px;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: var(--text-muted);
}

.mobile-toc-list a.is-sub {
  padding-left: 0.85rem;
  font-size: 0.8125rem;
}

.mobile-toc-list a:hover {
  color: var(--accent);
}

/* Desktop Sticky TOC Rail (>= 1024px) */
.toc-rail {
  display: none;
}

@media (min-width: 1024px) {
  .toc-rail {
    display: block;
    position: sticky;
    top: 6rem;
    align-self: start;
  }
}

.toc-heading {
  margin: 0 0 0.85rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.toc-link {
  display: block;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.45;
  color: var(--text-muted);
  border-left: 2px solid transparent;
  padding-left: 0.75rem;
  transition: color 150ms ease, border-color 150ms ease;
}

.toc-link.is-sub {
  padding-left: 1.25rem;
  font-size: 0.78125rem;
}

.toc-link:hover {
  color: var(--text-primary);
}

.toc-link.is-active {
  color: var(--accent);
  border-left-color: var(--accent);
}

.toc-actions {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.toc-action-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0.25rem 0;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: var(--text-muted);
  cursor: pointer;
  text-align: left;
  transition: color 150ms ease;
}

.toc-action-btn:hover {
  color: var(--accent);
}

/* Long-Form Article Prose */
.prose {
  margin-top: 1.75rem;
  font-family: var(--font-serif);
  font-size: 1.125rem;
  line-height: 1.7;
  color: var(--text-body);
}

@media (min-width: 768px) {
  .prose {
    font-size: 1.1875rem;
    line-height: 1.75;
  }
}

.prose > :first-child {
  margin-top: 0;
}

.prose p,
.prose ul,
.prose ol,
.prose blockquote,
.prose .code-block,
.prose .table-wrap {
  margin: 0 0 1.35rem;
}

.prose h2,
.prose h3,
.prose h4 {
  font-family: var(--font-sans);
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.015em;
  line-height: 1.3;
  scroll-margin-top: 6rem;
}

.prose h2 {
  font-size: 1.375rem;
  margin: 2.35rem 0 0.85rem;
}

.prose h3 {
  font-size: 1.15rem;
  margin: 1.85rem 0 0.65rem;
}

.prose ul,
.prose ol {
  padding-left: 1.35rem;
}

.prose li + li {
  margin-top: 0.4rem;
}

.prose strong {
  color: var(--text-primary);
  font-weight: 600;
}

.prose a {
  color: var(--text-primary);
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-color: var(--border-subtle);
  transition: color 150ms ease, text-decoration-color 150ms ease;
}

.prose a:hover {
  color: var(--accent);
  text-decoration-color: var(--accent);
}

.prose blockquote {
  margin-left: 0;
  margin-right: 0;
  padding: 0.85rem 1.1rem;
  border: 1px solid var(--border-subtle);
  border-left: 3px solid var(--accent);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  border-radius: 0 0.375rem 0.375rem 0;
  color: var(--text-body);
}

.prose blockquote > :last-child {
  margin-bottom: 0;
}

.prose :not(pre) > code {
  font-family: var(--font-mono);
  font-size: 0.84em;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  padding: 0.12em 0.35em;
  border-radius: 0.25rem;
  color: var(--text-primary);
}

.prose .code-block {
  background: var(--code-bg);
  border: 1px solid var(--code-border);
  border-radius: 0.5rem;
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.prose .code-block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.85rem;
  background: var(--code-header-bg);
  border-bottom: 1px solid var(--code-border);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--code-muted);
}

.prose .code-copy-btn {
  appearance: none;
  border: 1px solid var(--code-border);
  background: transparent;
  color: var(--code-muted);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  padding: 0.2rem 0.55rem;
  border-radius: 0.25rem;
  cursor: pointer;
  transition: color 150ms ease, border-color 150ms ease, background-color 150ms ease;
}

.prose .code-copy-btn:hover {
  color: #E5A93B;
  border-color: rgba(229, 169, 59, 0.45);
  background: rgba(255, 255, 255, 0.05);
}

.prose .code-block pre {
  margin: 0;
  padding: 0.95rem 1rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.84375rem;
  line-height: 1.6;
  color: var(--code-text);
}

.prose .code-block pre code {
  font-family: var(--font-mono);
  background: transparent;
  border: 0;
  padding: 0;
  color: inherit;
}

.prose .prose-img {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: 0.375rem;
  border: 1px solid var(--border-image);
  margin: 1.5rem 0;
}

.prose hr {
  border: 0;
  border-top: 1px solid var(--border-subtle);
  margin: 2.25rem 0;
}

.prose .table-wrap {
  width: 100%;
  overflow-x: auto;
  background: var(--bg-card);
  border: 1px solid var(--border-strong);
  border-radius: 0.5rem;
  box-shadow: var(--shadow-xs);
}

.prose table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-sans);
  font-size: 0.9rem;
}

.prose th,
.prose td {
  padding: 0.6rem 0.85rem;
  border-bottom: 1px solid var(--border-subtle);
  text-align: left;
  vertical-align: top;
}

.prose th {
  background: var(--bg-surface);
  color: var(--text-primary);
  font-weight: 600;
}

.prose tr:last-child td {
  border-bottom: 0;
}

/* Closing Discussion Box, Prev/Next & Related Writing */
.discussion-box {
  margin-top: 2.5rem;
  padding: 1.25rem;
  border-radius: 0.625rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

@media (min-width: 640px) {
  .discussion-box {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.discussion-text strong {
  display: block;
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text-primary);
}

.discussion-text span {
  display: block;
  margin-top: 0.2rem;
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  color: var(--text-muted);
}

.discussion-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  flex-shrink: 0;
}

.btn-surface {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.4rem 0.85rem;
  border-radius: 0.375rem;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: var(--shadow-xs);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}

.btn-surface:hover {
  border-color: var(--accent-border);
  color: var(--accent);
  background: var(--bg-hover);
}

.post-nav {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border-subtle);
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 640px) {
  .post-nav {
    grid-template-columns: 1fr 1fr;
  }
}

.post-nav-card {
  display: block;
  padding: 0.85rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
  transition: border-color 150ms ease, background-color 150ms ease;
}

.post-nav-card:hover {
  border-color: var(--accent-border);
  background: var(--bg-hover);
}

.post-nav-card.is-next {
  text-align: right;
}

.post-nav-dir {
  display: block;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
}

.post-nav-title {
  display: block;
  margin-top: 0.25rem;
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.post-nav-card:hover .post-nav-title {
  color: var(--accent);
}

.related-section {
  margin-top: 2.5rem;
  padding-top: 1.75rem;
  border-top: 1px solid var(--border-subtle);
}

.related-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.85rem;
  margin-top: 0.85rem;
}

@media (min-width: 640px) {
  .related-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.related-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 1rem;
  border-radius: 0.5rem;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
  transition: border-color 150ms ease, background-color 150ms ease;
}

.related-card:hover {
  border-color: var(--accent-border);
  background: var(--bg-hover);
}

.related-card-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--text-primary);
}

.related-card:hover .related-card-title {
  color: var(--accent);
}

/* Search Modal (Cmd+K) */
.search-modal[hidden] {
  display: none;
}

.search-modal {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 1rem 1rem;
  background: rgba(10, 11, 14, 0.72);
  backdrop-filter: blur(4px);
}

.search-dialog {
  width: 100%;
  max-width: 580px;
  border-radius: 0.75rem;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.search-input-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--border-subtle);
}

.search-input-row svg {
  color: var(--text-muted);
  flex-shrink: 0;
}

.search-modal-input {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  outline: none;
}

.search-modal-input::placeholder {
  color: var(--text-muted);
}

.search-esc-btn {
  appearance: none;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  padding: 0.2rem 0.45rem;
  border-radius: 0.25rem;
  cursor: pointer;
}

.search-results {
  max-height: 360px;
  overflow-y: auto;
  padding: 0.5rem;
}

.search-result-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.65rem 0.75rem;
  border-radius: 0.5rem;
  transition: background-color 120ms ease;
}

.search-result-item:hover,
.search-result-item.is-selected {
  background: var(--bg-surface);
}

.search-result-title {
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.search-result-item:hover .search-result-title,
.search-result-item.is-selected .search-result-title {
  color: var(--accent);
}

.search-result-meta {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--text-muted);
}

.search-empty {
  padding: 1.5rem 1rem;
  text-align: center;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: var(--text-muted);
}

/* Clean Footer */
.site-footer {
  background: var(--bg-footer);
  border-top: 1px solid var(--border-subtle);
  margin-top: 4rem;
  padding: 2rem 0;
}

.footer-inner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 0 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  font-size: 0.875rem;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .footer-inner {
    padding: 0 1.5rem;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

@media (min-width: 1280px) {
  .footer-inner {
    padding: 0 2rem;
  }
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem;
}

.footer-links a {
  color: var(--text-muted);
  transition: color 150ms ease;
}

.footer-links a:hover {
  color: var(--text-primary);
}

.empty-state {
  padding: 2.5rem 0;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 0.9375rem;
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reading-progress { transition: none; }
}
`.trim();
