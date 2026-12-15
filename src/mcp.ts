import type { Context } from 'hono';
import { requireWriter } from './auth';
import { getSiteConfig, updateSiteConfig } from './config';
import { HttpError, siteUrl } from './http';
import { getPostBySlug, listPosts, serializePost, setPostRating } from './posts';
import { parseManualRating, ratePostWithAI } from './slop';
import { assignThemeToBlog, createTheme, listThemes, updateTheme } from './themes';

type AppContext = Context<{ Bindings: Env }>;

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const PALETTE_SCHEMA = {
  type: 'object',
  description: 'Optional partial palette overrides (hex, rgb/rgba, or hsl/hsla colors).',
  properties: {
    bg_page: { type: 'string' },
    bg_card: { type: 'string' },
    bg_surface: { type: 'string' },
    bg_hover: { type: 'string' },
    bg_footer: { type: 'string' },
    border_subtle: { type: 'string' },
    border_strong: { type: 'string' },
    border_image: { type: 'string' },
    text_primary: { type: 'string' },
    text_body: { type: 'string' },
    text_muted: { type: 'string' },
    accent: { type: 'string' },
    accent_soft: { type: 'string' },
    accent_border: { type: 'string' },
    header_bg: { type: 'string' },
    ambient_top: { type: 'string' },
    code_bg: { type: 'string' },
    code_header_bg: { type: 'string' },
    code_border: { type: 'string' },
    code_text: { type: 'string' },
    code_muted: { type: 'string' },
  },
};

const FONTS_SCHEMA = {
  type: 'object',
  properties: {
    serif: { type: 'string' },
    sans: { type: 'string' },
    mono: { type: 'string' },
    google_fonts_url: { type: 'string' },
  },
};

export const MCP_TOOLS = [
  {
    name: 'list_themes',
    description: 'List all themes stored in D1 along with which theme is currently assigned to the blog.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_theme',
    description: 'Create a new custom theme in D1 with light/dark palette tokens, fonts, and optional custom CSS.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        slug: { type: 'string', description: 'URL-safe lowercase slug (derived from name if omitted).' },
        name: { type: 'string', description: 'Human-readable theme name.' },
        description: { type: 'string', description: 'Short description of the theme.' },
        light: PALETTE_SCHEMA,
        dark: PALETTE_SCHEMA,
        fonts: FONTS_SCHEMA,
        custom_css: { type: 'string', description: 'Optional sanitized CSS overrides.' },
      },
    },
  },
  {
    name: 'update_theme',
    description: 'Update an existing theme palette, fonts, metadata, or custom CSS by slug.',
    inputSchema: {
      type: 'object',
      required: ['slug'],
      properties: {
        slug: { type: 'string', description: 'Existing theme slug to update.' },
        name: { type: 'string' },
        description: { type: 'string' },
        light: PALETTE_SCHEMA,
        dark: PALETTE_SCHEMA,
        fonts: FONTS_SCHEMA,
        custom_css: { type: 'string' },
      },
    },
  },
  {
    name: 'assign_theme',
    description: 'Assign a theme by slug as the active theme in SiteConfig for the blog.',
    inputSchema: {
      type: 'object',
      required: ['slug'],
      properties: {
        slug: { type: 'string', description: 'Theme slug to activate on the blog.' },
      },
    },
  },
  {
    name: 'get_site_config',
    description: 'Read current SiteConfig options stored in D1.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'update_site_config',
    description: 'Update SiteConfig options in D1 (site_name, tagline, subtitle, description, default_author, social links, posts_per_page, default_color_mode, active_theme_slug).',
    inputSchema: {
      type: 'object',
      properties: {
        site_name: { type: 'string' },
        tagline: { type: 'string' },
        subtitle: { type: 'string' },
        description: { type: 'string' },
        default_author: { type: 'string' },
        mastodon_url: { type: 'string' },
        mastodon_handle: { type: 'string' },
        website_url: { type: 'string' },
        posts_per_page: { type: 'number' },
        default_color_mode: { type: 'string', enum: ['dark', 'light'] },
        active_theme_slug: { type: 'string' },
      },
    },
  },
  {
    name: 'list_posts',
    description: 'List blog posts with their stop-slop ratings and metadata.',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'number', description: 'Page number (default 1).' },
        limit: { type: 'number', description: 'Page size (default 20, max 100).' },
        include_drafts: { type: 'boolean', description: 'Include draft posts (default true).' },
      },
    },
  },
  {
    name: 'rate_post',
    description: 'Evaluate and save a 1-10 stop-slop rating for a post (using Workers AI rubric or manual override).',
    inputSchema: {
      type: 'object',
      required: ['slug'],
      properties: {
        slug: { type: 'string', description: 'Post slug to rate.' },
        mode: { type: 'string', enum: ['ai', 'manual'], description: 'Rating mode (default ai).' },
        rating: { type: 'number', description: 'Manual 1-10 score when mode is manual.' },
        notes: { type: 'string', description: 'Optional evaluation note for manual mode.' },
      },
    },
  },
];

function rpcResult(id: string | number | null, result: unknown): Response {
  return Response.json({ jsonrpc: '2.0', id, result });
}

function rpcError(id: string | number | null, code: number, message: string): Response {
  return Response.json({ jsonrpc: '2.0', id, error: { code, message } });
}

async function runTool(
  env: Env,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case 'list_themes': {
      const [themes, config] = await Promise.all([listThemes(env), getSiteConfig(env)]);
      return { active_theme_slug: config.active_theme_slug, themes };
    }
    case 'create_theme': {
      const theme = await createTheme(env, args);
      return { theme };
    }
    case 'update_theme': {
      const slug = typeof args.slug === 'string' ? args.slug.trim().toLowerCase() : '';
      if (!slug) throw new HttpError('slug is required', 400, { field: 'slug' });
      const theme = await updateTheme(env, slug, args);
      return { theme };
    }
    case 'assign_theme': {
      const slug = typeof args.slug === 'string' ? args.slug.trim().toLowerCase() : '';
      if (!slug) throw new HttpError('slug is required', 400, { field: 'slug' });
      const theme = await assignThemeToBlog(env, slug);
      const config = await getSiteConfig(env);
      return { active_theme_slug: config.active_theme_slug, theme };
    }
    case 'get_site_config': {
      return { config: await getSiteConfig(env) };
    }
    case 'update_site_config': {
      return { config: await updateSiteConfig(env, args) };
    }
    case 'list_posts': {
      const page = Math.max(1, Math.round(Number(args.page || 1)));
      const limit = Math.max(1, Math.min(100, Math.round(Number(args.limit || 20))));
      const includeDrafts = args.include_drafts === undefined ? true : Boolean(args.include_drafts);
      const { posts, total } = await listPosts(env, { page, limit, includeDrafts });
      const base = siteUrl(env);
      return {
        total,
        page,
        limit,
        posts: posts.map((post) => serializePost(post, base)),
      };
    }
    case 'rate_post': {
      const slug = typeof args.slug === 'string' ? args.slug.trim() : '';
      if (!slug) throw new HttpError('slug is required', 400, { field: 'slug' });
      const post = await getPostBySlug(env, slug);
      if (!post) throw new HttpError('Post not found', 404);
      const mode = args.mode === 'manual' || args.rating !== undefined ? 'manual' : 'ai';
      if (mode === 'manual') {
        const parsed = parseManualRating(args.rating, args.notes);
        const updated = await setPostRating(env, slug, parsed.rating, parsed.breakdown);
        return { post: serializePost(updated, siteUrl(env)) };
      }
      const breakdown = await ratePostWithAI(env, post.title, post.content);
      const updated = await setPostRating(env, slug, breakdown.rating, JSON.stringify(breakdown));
      return { post: serializePost(updated, siteUrl(env)), breakdown };
    }
    default:
      throw new HttpError(`Unknown MCP tool: ${name}`, 404);
  }
}

export async function handleMcpGet(c: AppContext): Promise<Response> {
  return c.json({
    name: 'microblog-mcp',
    version: '1.0.0',
    transport: 'streamable-http',
    endpoint: '/mcp',
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
  });
}

export async function handleMcpPost(c: AppContext): Promise<Response> {
  const denied = await requireWriter(c);
  if (denied) return denied;

  let req: JsonRpcRequest;
  try {
    req = await c.req.json<JsonRpcRequest>();
  } catch {
    return rpcError(null, -32700, 'Parse error: expected valid JSON-RPC 2.0 body');
  }

  const id = req.id === undefined ? null : req.id;
  const method = req.method || '';

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: { name: 'microblog-mcp', version: '1.0.0' },
    });
  }

  if (method === 'notifications/initialized') {
    if (req.id === undefined) return new Response(null, { status: 204 });
    return rpcResult(id, {});
  }

  if (method === 'ping') {
    return rpcResult(id, {});
  }

  if (method === 'tools/list') {
    return rpcResult(id, { tools: MCP_TOOLS });
  }

  if (method === 'tools/call') {
    const params = req.params || {};
    const toolName = typeof params.name === 'string' ? params.name : '';
    const args =
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};
    if (!toolName) {
      return rpcError(id, -32602, 'Invalid params: tool name is required');
    }

    try {
      const output = await runTool(c.env, toolName, args);
      return rpcResult(id, {
        content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
        structuredContent: output,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Tool execution failed';
      return rpcResult(id, {
        content: [{ type: 'text', text: message }],
        isError: true,
      });
    }
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}
