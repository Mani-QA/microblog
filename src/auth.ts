import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

type AuthContext = Context<{ Bindings: Env }>;

interface Session {
  expires: number;
}

const sessions = new Map<string, Session>();
const accessJwksCache = new Map<string, { keys: JsonWebKey[]; expiresAt: number }>();

function pruneSessions(): void {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (session.expires < now) sessions.delete(token);
  }
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function timingSafeEqualString(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(new Uint8Array(providedHash), new Uint8Array(expectedHash));
}

function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header.trim());
  return match ? match[1] : null;
}

export async function hasValidBearer(c: AuthContext): Promise<boolean> {
  const header = c.req.header('Authorization');
  if (!header) return false;
  const token = bearerToken(header);
  const expected = c.env.BLOG_API_TOKEN;
  if (!token || !expected) return false;
  return timingSafeEqualString(token, expected);
}

function decodeBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const raw = atob(normalized + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function fetchAccessJwks(teamDomain: string): Promise<JsonWebKey[]> {
  const clean = teamDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const host = clean.includes('.') ? clean : `${clean}.cloudflareaccess.com`;
  const url = `https://${host}/cdn-cgi/access/certs`;
  const cached = accessJwksCache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.keys;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as { keys?: JsonWebKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  accessJwksCache.set(url, { keys, expiresAt: Date.now() + 10 * 60 * 1000 });
  return keys;
}

export async function hasValidCloudflareAccess(c: AuthContext): Promise<boolean> {
  const team = c.env.CF_ACCESS_TEAM_DOMAIN?.trim();
  const aud = c.env.CF_ACCESS_AUD?.trim();
  if (!team || !aud) return false;

  const jwt = c.req.header('Cf-Access-Jwt-Assertion');
  if (!jwt) return false;
  const parts = jwt.split('.');
  if (parts.length !== 3) return false;

  try {
    const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0]))) as {
      kid?: string;
      alg?: string;
    };
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1]))) as {
      aud?: string | string[];
      exp?: number;
    };
    if (header.alg !== 'RS256') return false;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) return false;
    const audList = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audList.includes(aud)) return false;

    const keys = await fetchAccessJwks(team);
    const matching = header.kid
      ? keys.filter((k) => (k as JsonWebKey & { kid?: string }).kid === header.kid)
      : keys;
    const signedInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = decodeBase64Url(parts[2]);

    for (const jwk of matching) {
      try {
        const key = await crypto.subtle.importKey(
          'jwk',
          jwk,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false,
          ['verify'],
        );
        const ok = await crypto.subtle.verify(
          'RSASSA-PKCS1-v1_5',
          key,
          signature,
          signedInput,
        );
        if (ok) return true;
      } catch {
        // Try next key.
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function hasValidSession(c: AuthContext): Promise<boolean> {
  const token = getCookie(c, 'admin_session');
  if (!token) return false;

  const now = Date.now();
  const cached = sessions.get(token);
  if (cached) {
    if (cached.expires >= now) return true;
    sessions.delete(token);
  }

  try {
    const tokenHash = await sha256Hex(token);
    const row = await c.env.DB.prepare(
      'SELECT expires_at FROM admin_sessions WHERE token_hash = ?',
    )
      .bind(tokenHash)
      .first<{ expires_at: number }>();
    if (!row) return false;
    if (Number(row.expires_at) < now) {
      await c.env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?')
        .bind(tokenHash)
        .run()
        .catch(() => {});
      return false;
    }
    sessions.set(token, { expires: Number(row.expires_at) });
    return true;
  } catch {
    return false;
  }
}

export async function isPrivileged(c: AuthContext): Promise<boolean> {
  const header = c.req.header('Authorization');
  if (header) return hasValidBearer(c);
  if (await hasValidSession(c)) return true;
  return hasValidCloudflareAccess(c);
}

/** Public when anonymous. 401 when an Authorization header is present but wrong. */
export async function readAccess(c: AuthContext): Promise<'privileged' | 'public' | Response> {
  const header = c.req.header('Authorization');
  if (header) {
    if (!(await hasValidBearer(c))) return c.json({ error: 'Unauthorized' }, 401);
    return 'privileged';
  }
  if (await hasValidSession(c)) return 'privileged';
  if (await hasValidCloudflareAccess(c)) return 'privileged';
  return 'public';
}

/**
 * Machine clients authenticate with Authorization: Bearer <BLOG_API_TOKEN>.
 * The admin UI authenticates with the session cookie (or Cloudflare Access) when that header is absent.
 * A present but invalid Authorization header is rejected and does not fall through.
 */
export async function requireWriter(c: AuthContext): Promise<Response | null> {
  const header = c.req.header('Authorization');
  if (header) {
    const ok = await hasValidBearer(c);
    if (!ok) return c.json({ error: 'Unauthorized' }, 401);
    return null;
  }
  if (await hasValidSession(c)) return null;
  if (await hasValidCloudflareAccess(c)) return null;
  return c.json({ error: 'Unauthorized' }, 401);
}

export async function login(c: AuthContext): Promise<Response> {
  let body: { password?: unknown };
  try {
    body = await c.req.json<{ password?: unknown }>();
  } catch {
    return c.json({ error: 'Password is required' }, 400);
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) return c.json({ error: 'Password is required' }, 400);

  const expectedAdmin = c.env.ADMIN_PASSWORD;
  const expectedToken = c.env.BLOG_API_TOKEN;
  if (!expectedAdmin && !expectedToken) {
    console.error(JSON.stringify({ message: 'ADMIN_PASSWORD is not configured' }));
    return c.json({ error: 'Server configuration error' }, 500);
  }

  const [validAdmin, validToken] = await Promise.all([
    expectedAdmin ? timingSafeEqualString(password, expectedAdmin) : Promise.resolve(false),
    expectedToken ? timingSafeEqualString(password, expectedToken) : Promise.resolve(false),
  ]);

  if (!validAdmin && !validToken) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return c.json({ error: 'Invalid password' }, 401);
  }

  pruneSessions();
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const sessionToken = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const expires = Date.now() + 24 * 60 * 60 * 1000;
  sessions.set(sessionToken, { expires });

  try {
    const tokenHash = await sha256Hex(sessionToken);
    await c.env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at < ?')
      .bind(Date.now())
      .run()
      .catch(() => {});
    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)',
    )
      .bind(tokenHash, expires)
      .run();
  } catch {
    // In-memory fallback still allows the isolate to authenticate if migration hasn't run yet.
  }

  const isSecure = new URL(c.req.url).protocol === 'https:';
  setCookie(c, 'admin_session', sessionToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'Lax',
    path: '/',
    maxAge: 24 * 60 * 60,
  });

  return c.json({ success: true, message: 'Login successful' });
}

export async function logout(c: AuthContext): Promise<Response> {
  const token = getCookie(c, 'admin_session');
  if (token) {
    sessions.delete(token);
    try {
      const tokenHash = await sha256Hex(token);
      await c.env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?')
        .bind(tokenHash)
        .run();
    } catch {
      // Ignore if table doesn't exist yet.
    }
  }
  deleteCookie(c, 'admin_session', { path: '/' });
  return c.json({ success: true, message: 'Logged out' });
}

export async function verify(c: AuthContext): Promise<Response> {
  if ((await hasValidSession(c)) || (await hasValidCloudflareAccess(c))) {
    return c.json({ authenticated: true });
  }
  deleteCookie(c, 'admin_session', { path: '/' });
  return c.json({ authenticated: false }, 401);
}
