export interface StopSlopBreakdown {
  directness: number;
  rhythm: number;
  trust: number;
  authenticity: number;
  density: number;
  total_50: number;
  rating: number;
  needs_revision: boolean;
  notes: string;
  source: 'ai' | 'heuristic' | 'manual';
  model?: string;
  rated_at: string;
}

export interface Post {
  id: number;
  slug: string;
  title: string;
  content: string;
  tags: string | null;
  category: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  cover_alt?: string | null;
  author?: string | null;
  draft?: boolean | number;
  published_at?: string | null;
  url?: string;
  slop_rating?: number | null;
  slop_breakdown?: StopSlopBreakdown | null;
}

export interface CreatePostInput {
  slug?: string;
  title: string;
  content_md?: string;
  content?: string;
  excerpt?: string | null;
  tags?: string;
  category?: string;
  author?: string;
  draft?: boolean;
  published_at?: string | null;
  cover_alt?: string | null;
  image_url?: string | null;
  slop_rating?: number | null;
  slop_breakdown?: string | StopSlopBreakdown | null;
}

export type UpdatePostInput = Partial<CreatePostInput>;

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse {
  posts: Post[];
  pagination: Pagination;
}

export interface SiteConfig {
  site_name: string;
  tagline: string;
  subtitle: string;
  description: string;
  default_author: string;
  mastodon_url: string;
  mastodon_handle: string;
  website_url: string;
  posts_per_page: number;
  default_color_mode: 'dark' | 'light';
  active_theme_slug: string;
  updated_at?: string;
}

export interface ThemePalette {
  bg_page: string;
  bg_card: string;
  bg_surface: string;
  bg_hover: string;
  bg_footer: string;
  border_subtle: string;
  border_strong: string;
  border_image: string;
  text_primary: string;
  text_body: string;
  text_muted: string;
  accent: string;
  accent_soft: string;
  accent_border: string;
  header_bg: string;
  ambient_top: string;
  code_bg: string;
  code_header_bg: string;
  code_border: string;
  code_text: string;
  code_muted: string;
}

export interface ThemeFonts {
  serif: string;
  sans: string;
  mono: string;
  google_fonts_url?: string;
}

export interface ThemeTokens {
  light: ThemePalette;
  dark: ThemePalette;
  fonts: ThemeFonts;
  custom_css?: string;
}

export interface ThemeRecord {
  id: number;
  slug: string;
  name: string;
  description: string;
  is_default: boolean;
  tokens: ThemeTokens;
  created_at: string;
  updated_at: string;
}

export interface ApiError {
  error: string;
  details?: string;
}
