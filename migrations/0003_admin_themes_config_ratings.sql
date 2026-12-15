-- Add stop-slop ratings on posts, persistent admin sessions, site_config, and themes.

ALTER TABLE posts ADD COLUMN slop_rating REAL;
ALTER TABLE posts ADD COLUMN slop_breakdown TEXT;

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

INSERT OR IGNORE INTO themes (slug, name, description, is_default, tokens_json) VALUES (
  'editorial-terminal',
  'Editorial Terminal',
  'Default literary serif & amber terminal palette on warm stone or obsidian.',
  1,
  '{"light":{"bg_page":"#F3F1EB","bg_card":"#FFFFFF","bg_surface":"#EAE6DC","bg_hover":"#DFDACE","bg_footer":"#EAE6DC","border_subtle":"#D8D3C8","border_strong":"#C2BCB0","border_image":"rgba(17, 19, 24, 0.16)","text_primary":"#111318","text_body":"#252932","text_muted":"#525866","accent":"#A14507","accent_soft":"rgba(161, 69, 7, 0.12)","accent_border":"rgba(161, 69, 7, 0.45)","header_bg":"rgba(255, 255, 255, 0.92)","ambient_top":"rgba(161, 69, 7, 0.05)","code_bg":"#181A1F","code_header_bg":"#20232B","code_border":"#2C303B","code_text":"#ECEEF2","code_muted":"#9BA2B0"},"dark":{"bg_page":"#111214","bg_card":"#16181D","bg_surface":"#1D2027","bg_hover":"#252933","bg_footer":"rgba(22, 24, 29, 0.7)","border_subtle":"#262932","border_strong":"#353A47","border_image":"rgba(255, 255, 255, 0.09)","text_primary":"#ECEEF2","text_body":"#C9CDD6","text_muted":"#8B92A0","accent":"#E5A93B","accent_soft":"rgba(229, 169, 59, 0.12)","accent_border":"rgba(229, 169, 59, 0.38)","header_bg":"rgba(17, 18, 20, 0.88)","ambient_top":"rgba(229, 169, 59, 0.055)","code_bg":"#181A1F","code_header_bg":"#1D2027","code_border":"#262932","code_text":"#ECEEF2","code_muted":"#8B92A0"},"fonts":{"serif":"\"Newsreader\", Georgia, Cambria, serif","sans":"\"Inter\", -apple-system, BlinkMacSystemFont, sans-serif","mono":"\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace","google_fonts_url":"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap"},"custom_css":""}'
);

INSERT OR IGNORE INTO themes (slug, name, description, is_default, tokens_json) VALUES (
  'swiss-monolith',
  'Swiss Monolith',
  'High-contrast gallery slate and cobalt blue inspired by Swiss print grids.',
  0,
  '{"light":{"bg_page":"#F4F5F7","bg_card":"#FFFFFF","bg_surface":"#E6E9EF","bg_hover":"#DAE0E9","bg_footer":"#E6E9EF","border_subtle":"#CFD6E2","border_strong":"#B4BFCF","border_image":"rgba(17, 19, 24, 0.16)","text_primary":"#111318","text_body":"#252932","text_muted":"#525866","accent":"#1D4ED8","accent_soft":"rgba(29, 78, 216, 0.12)","accent_border":"rgba(29, 78, 216, 0.42)","header_bg":"rgba(255, 255, 255, 0.92)","ambient_top":"rgba(29, 78, 216, 0.05)","code_bg":"#181A1F","code_header_bg":"#20232B","code_border":"#2C303B","code_text":"#ECEEF2","code_muted":"#9BA2B0"},"dark":{"bg_page":"#0D1017","bg_card":"#131722","bg_surface":"#1A202E","bg_hover":"#222A3D","bg_footer":"rgba(19, 23, 34, 0.78)","border_subtle":"#242C3D","border_strong":"#334059","border_image":"rgba(255, 255, 255, 0.09)","text_primary":"#ECEEF2","text_body":"#C9CDD6","text_muted":"#8B92A0","accent":"#60A5FA","accent_soft":"rgba(96, 165, 250, 0.14)","accent_border":"rgba(96, 165, 250, 0.42)","header_bg":"rgba(13, 16, 23, 0.88)","ambient_top":"rgba(96, 165, 250, 0.06)","code_bg":"#131722","code_header_bg":"#1A202E","code_border":"#242C3D","code_text":"#ECEEF2","code_muted":"#8B92A0"},"fonts":{"serif":"\"Newsreader\", Georgia, Cambria, serif","sans":"\"Inter\", -apple-system, BlinkMacSystemFont, sans-serif","mono":"\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace","google_fonts_url":"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap"},"custom_css":""}'
);

INSERT OR IGNORE INTO themes (slug, name, description, is_default, tokens_json) VALUES (
  'botanical-ink',
  'Botanical Ink',
  'Warm parchment and deep forest pine with muted sage and copper tones.',
  0,
  '{"light":{"bg_page":"#F1EFE7","bg_card":"#FCFBF7","bg_surface":"#E3E0D4","bg_hover":"#D7D3C4","bg_footer":"#E3E0D4","border_subtle":"#CFCBB9","border_strong":"#B5B09C","border_image":"rgba(17, 19, 24, 0.16)","text_primary":"#111318","text_body":"#252932","text_muted":"#525866","accent":"#1F6A4A","accent_soft":"rgba(31, 106, 74, 0.12)","accent_border":"rgba(31, 106, 74, 0.42)","header_bg":"rgba(255, 255, 255, 0.92)","ambient_top":"rgba(31, 106, 74, 0.05)","code_bg":"#181A1F","code_header_bg":"#20232B","code_border":"#2C303B","code_text":"#ECEEF2","code_muted":"#9BA2B0"},"dark":{"bg_page":"#0F1512","bg_card":"#151D19","bg_surface":"#1C2721","bg_hover":"#23322A","bg_footer":"rgba(21, 29, 25, 0.75)","border_subtle":"#25332C","border_strong":"#34473D","border_image":"rgba(255, 255, 255, 0.09)","text_primary":"#ECEEF2","text_body":"#C9CDD6","text_muted":"#8B92A0","accent":"#5EEAD4","accent_soft":"rgba(94, 234, 212, 0.12)","accent_border":"rgba(94, 234, 212, 0.36)","header_bg":"rgba(15, 21, 18, 0.88)","ambient_top":"rgba(94, 234, 212, 0.05)","code_bg":"#151D19","code_header_bg":"#1C2721","code_border":"#25332C","code_text":"#ECEEF2","code_muted":"#8B92A0"},"fonts":{"serif":"\"Newsreader\", Georgia, Cambria, serif","sans":"\"Inter\", -apple-system, BlinkMacSystemFont, sans-serif","mono":"\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace","google_fonts_url":"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap"},"custom_css":""}'
);

INSERT OR IGNORE INTO themes (slug, name, description, is_default, tokens_json) VALUES (
  'cyber-phosphor',
  'Cyber Phosphor',
  'Crisp phosphor emerald terminal accents over deep obsidian and cool platinum.',
  0,
  '{"light":{"bg_page":"#EEF2F1","bg_card":"#FFFFFF","bg_surface":"#DFE6E3","bg_hover":"#D0DAD6","bg_footer":"#DFE6E3","border_subtle":"#C5D1CC","border_strong":"#A9B9B2","border_image":"rgba(17, 19, 24, 0.16)","text_primary":"#111318","text_body":"#252932","text_muted":"#525866","accent":"#047857","accent_soft":"rgba(4, 120, 87, 0.12)","accent_border":"rgba(4, 120, 87, 0.44)","header_bg":"rgba(255, 255, 255, 0.92)","ambient_top":"rgba(4, 120, 87, 0.05)","code_bg":"#181A1F","code_header_bg":"#20232B","code_border":"#2C303B","code_text":"#ECEEF2","code_muted":"#9BA2B0"},"dark":{"bg_page":"#0A0D0C","bg_card":"#111615","bg_surface":"#18201E","bg_hover":"#202B28","bg_footer":"rgba(17, 22, 21, 0.78)","border_subtle":"#222E2A","border_strong":"#31423C","border_image":"rgba(255, 255, 255, 0.09)","text_primary":"#ECEEF2","text_body":"#C9CDD6","text_muted":"#8B92A0","accent":"#34D399","accent_soft":"rgba(52, 211, 153, 0.13)","accent_border":"rgba(52, 211, 153, 0.40)","header_bg":"rgba(10, 13, 12, 0.88)","ambient_top":"rgba(52, 211, 153, 0.055)","code_bg":"#0E1312","code_header_bg":"#151C1A","code_border":"#222E2A","code_text":"#ECEEF2","code_muted":"#8B92A0"},"fonts":{"serif":"\"Newsreader\", Georgia, Cambria, serif","sans":"\"Inter\", -apple-system, BlinkMacSystemFont, sans-serif","mono":"\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace","google_fonts_url":"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap"},"custom_css":""}'
);
