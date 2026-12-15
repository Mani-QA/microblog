-- Full schema for a brand-new D1 database.
-- Do not run this file against the live database; apply migrations/ instead.

CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    tags TEXT,
    category TEXT,
    image_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    excerpt TEXT,
    cover_image_url TEXT,
    cover_alt TEXT,
    author TEXT DEFAULT 'Manivannan Gajendran',
    draft INTEGER NOT NULL DEFAULT 0,
    published_at DATETIME,
    slop_rating REAL,
    slop_breakdown TEXT
);

CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_draft_published ON posts(draft, published_at DESC, created_at DESC);

CREATE TRIGGER IF NOT EXISTS update_posts_timestamp
AFTER UPDATE ON posts
BEGIN
    UPDATE posts SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS site_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    site_name TEXT NOT NULL DEFAULT 'ManiG Blog',
    tagline TEXT NOT NULL DEFAULT 'Of the Agents, By the Agents, For the Agents.',
    subtitle TEXT NOT NULL DEFAULT 'Notes on AI agents, orchestration, evals, and production infrastructure.',
    description TEXT NOT NULL DEFAULT 'Of the Agents, By the Agents, For the Agents.',
    default_author TEXT NOT NULL DEFAULT 'Manivannan Gajendran',
    mastodon_url TEXT NOT NULL DEFAULT 'https://mastodon.social/@ManiG_Dev',
    mastodon_handle TEXT NOT NULL DEFAULT '@ManiG_Dev@mastodon.social',
    website_url TEXT NOT NULL DEFAULT 'https://manig.dev',
    posts_per_page INTEGER NOT NULL DEFAULT 20,
    default_color_mode TEXT NOT NULL DEFAULT 'dark',
    active_theme_slug TEXT NOT NULL DEFAULT 'editorial-terminal',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO site_config (id) VALUES (1);

CREATE TABLE IF NOT EXISTS themes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    is_default INTEGER NOT NULL DEFAULT 0,
    tokens_json TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
