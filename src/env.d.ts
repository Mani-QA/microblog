interface Env {
  /** Set with `wrangler secret put ADMIN_PASSWORD`. Not a wrangler.toml var. */
  ADMIN_PASSWORD: string;
  /** Set with `wrangler secret put BLOG_API_TOKEN`. Not a wrangler.toml var. */
  BLOG_API_TOKEN: string;
  /** Optional Cloudflare Workers AI binding. */
  AI?: Ai;
  /** Optional Cloudflare Access team domain (e.g. `myteam` or `https://myteam.cloudflareaccess.com`). */
  CF_ACCESS_TEAM_DOMAIN?: string;
  /** Optional Cloudflare Access Policy Application Audience (AUD) tag. */
  CF_ACCESS_AUD?: string;
}
