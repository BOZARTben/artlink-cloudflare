export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

interface LinkRow {
  id: string;
  original_url: string;
  short_slug: string;
  title: string;
  clicks: number;
  is_active: number;
  redirect_code: number;
  created_at: string;
  updated_at: string;
  last_clicked_at: string;
  qr_color: string;
  qr_bg: string;
}

interface DailyRow {
  link_id: string;
  day: string;
  clicks: number;
}

const SLUG_REGEX = /^[a-zA-Z0-9_-]{3,40}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const BASE62 = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const SESSION_COOKIE = 'artlink_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 gün

const RESERVED_SLUGS = new Set([
  'api',
  's',
  'assets',
  'static',
  'healthz',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'index.html',
  'login',
  'logout',
  'dashboard',
  'admin',
  'settings',
  'analytics',
  'privacy',
  'terms',
  'manifest.json',
  'sw.js',
  'artlink',
  'null',
  'undefined',
]);

function withSecurityHeaders(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  });
  return withSecurityHeaders(
    new Response(JSON.stringify(data), {
      status,
      headers,
    })
  );
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStatusPage(opts: {
  status: number;
  codeLabel: string;
  title: string;
  message: string;
  slug?: string;
}): Response {
  const safeSlug = opts.slug ? escapeHtml(opts.slug) : '';
  const accentColor = opts.status === 410 ? '#F97316' : '#EF4444';
  const html = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(opts.title)} — ArtLink</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background-color: #0B0F17;
        background-image:
          linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px),
          linear-gradient(to right, rgba(6,182,212,0.055) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(6,182,212,0.055) 1px, transparent 1px);
        background-size: 24px 24px, 24px 24px, 120px 120px, 120px 120px;
        color: #FFFFFF;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      }
      .card {
        width: 100%;
        max-width: 480px;
        background: rgba(16, 22, 34, 0.92);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 20px;
        padding: 40px 32px;
        text-align: center;
        box-shadow: 0 24px 64px rgba(0,0,0,0.55);
      }
      .badge {
        display: inline-flex;
        align-items: center;
        padding: 6px 14px;
        border-radius: 999px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: ${accentColor};
        background: rgba(255,255,255,0.04);
        border: 1px solid rgba(255,255,255,0.1);
        margin-bottom: 20px;
      }
      h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 12px; }
      p { color: #94A3B8; font-size: 15px; line-height: 1.6; margin-bottom: 22px; }
      .slug-pill {
        display: inline-block;
        font-family: 'JetBrains Mono', monospace;
        font-size: 13px;
        color: #06B6D4;
        background: rgba(6,182,212,0.1);
        border: 1px solid rgba(6,182,212,0.28);
        border-radius: 10px;
        padding: 8px 14px;
        margin-bottom: 28px;
      }
      a.btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 12px 24px;
        border-radius: 12px;
        background: #06B6D4;
        color: #041016;
        text-decoration: none;
        font-weight: 700;
        font-size: 14px;
      }
      a.btn:hover { background: #22D3EE; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="badge">${escapeHtml(opts.codeLabel)}</div>
      <h1>${escapeHtml(opts.title)}</h1>
      <p>${escapeHtml(opts.message)}</p>
      ${safeSlug ? `<div class="slug-pill">/${safeSlug}</div><br />` : ''}
      <a class="btn" href="/">ArtLink Ana Sayfasına Dön</a>
    </main>
  </body>
</html>`;

  return withSecurityHeaders(
    new Response(html, {
      status: opts.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    })
  );
}

function generateSlug(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += BASE62[bytes[i] % BASE62.length];
  }
  return out;
}

function normalizeAndValidateUrl(rawUrl: unknown): { valid: boolean; url?: string; error?: string } {
  if (typeof rawUrl !== 'string') {
    return { valid: false, error: 'Lütfen geçerli bir URL metni girin.' };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Hedef URL alanı boş bırakılamaz.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL en fazla 2048 karakter olabilir.' };
  }
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch && !['http', 'https'].includes(schemeMatch[1].toLowerCase())) {
    return { valid: false, error: 'Yalnızca http:// ve https:// protokolleri desteklenir.' };
  }
  const candidate = schemeMatch ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'Yalnızca http:// ve https:// adresleri kısaltılabilir.' };
    }
    if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
      return { valid: false, error: 'Geçerli bir alan adı girin (ör. https://bozart.fun/portfolyo).' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: 'Geçersiz URL formatı. Örnek: https://bozart.fun/portfolyo' };
  }
}

function validateSlug(rawSlug: unknown): { valid: boolean; slug?: string; reason?: string; error?: string } {
  if (typeof rawSlug !== 'string') {
    return { valid: false, reason: 'invalid', error: 'Geçersiz takma ad.' };
  }
  const slug = rawSlug.trim();
  if (slug.length < 3 || slug.length > 40) {
    return {
      valid: false,
      reason: 'invalid',
      error: 'Özel slug 3 ile 40 karakter arasında olmalıdır.',
    };
  }
  if (!SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      reason: 'invalid',
      error: 'Slug yalnızca harf, rakam, tire (-) ve alt çizgi (_) içerebilir.',
    };
  }
  if (RESERVED_SLUGS.has(slug.toLowerCase())) {
    return {
      valid: false,
      reason: 'reserved',
      error: 'Bu kısa kod sistem tarafından ayrılmıştır. Başka bir ad seçin.',
    };
  }
  return { valid: true, slug };
}

function bytesToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(digest);
}

async function getSessionSecret(env: Env): Promise<string | null> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16) {
    return env.SESSION_SECRET.trim();
  }
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.trim().length > 0) {
    return sha256Hex(`artlink-session-key:${env.ADMIN_PASSWORD}`);
  }
  return null;
}

async function hmacSign(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return bytesToHex(sig);
}

async function createSessionToken(env: Env): Promise<string> {
  const secret = await getSessionSecret(env);
  if (!secret) throw new Error('SESSION_NOT_CONFIGURED');
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const nonce = bytesToHex(nonceBytes.buffer);
  const payload = `${exp}.${nonce}`;
  const sig = await hmacSign(secret, payload);
  return `${payload}.${sig}`;
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  const secret = await getSessionSecret(env);
  if (!secret) return false;
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  if (!nonce || !sig) return false;
  const expectedSig = await hmacSign(secret, `${expStr}.${nonce}`);
  return constantTimeEqual(sig, expectedSig);
}

function isSameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === url.host;
  } catch {
    return false;
  }
}

function serializeLink(row: LinkRow, dailyMap: Record<string, number>) {
  return {
    id: row.id,
    originalUrl: row.original_url,
    shortSlug: row.short_slug,
    title: row.title,
    clicks: Number(row.clicks || 0),
    isActive: row.is_active === 1,
    redirectCode: Number(row.redirect_code) === 301 ? 301 : 302,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastClickedAt: row.last_clicked_at || '',
    dailyClicks: dailyMap,
    qrColor: row.qr_color || '#06B6D4',
    qrBg: row.qr_bg || '#FFFFFF',
  };
}

async function loadDailyMap(db: D1Database, linkId: string): Promise<Record<string, number>> {
  const { results } = await db
    .prepare('SELECT day, clicks FROM daily_clicks WHERE link_id = ?')
    .bind(linkId)
    .all<DailyRow>();
  const map: Record<string, number> = {};
  for (const r of results || []) {
    map[r.day] = Number(r.clicks || 0);
  }
  return map;
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const data = await request.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

function buildCookieHeader(value: string, url: URL, maxAge: number): string {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (method !== 'GET' && method !== 'HEAD' && !isSameOrigin(request, url)) {
    return jsonResponse({ error: 'FORBIDDEN_ORIGIN', message: 'Geçersiz istek kaynağı.' }, 403);
  }

  // Auth status
  if (path === '/api/auth/me' && method === 'GET') {
    const configured = Boolean(env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.trim().length > 0);
    const authenticated = configured && (await isAuthenticated(request, env));
    return jsonResponse({ authenticated, configured });
  }

  // Login
  if (path === '/api/auth/login' && method === 'POST') {
    const configuredPass = env.ADMIN_PASSWORD?.trim();
    if (!configuredPass) {
      return jsonResponse(
        {
          error: 'AUTH_NOT_CONFIGURED',
          message:
            'Yönetici şifresi henüz tanımlanmadı. Cloudflare üzerinde "npx wrangler secret put ADMIN_PASSWORD" komutunu çalıştırın.',
        },
        503
      );
    }

    const body = await readJsonBody(request);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) {
      return jsonResponse({ error: 'INVALID_PASSWORD', message: 'Lütfen şifrenizi girin.' }, 400);
    }

    const [inputHash, expectedHash] = await Promise.all([
      sha256Hex(password),
      sha256Hex(configuredPass),
    ]);

    if (!constantTimeEqual(inputHash, expectedHash)) {
      return jsonResponse({ error: 'WRONG_PASSWORD', message: 'Şifre hatalı. Tekrar deneyin.' }, 401);
    }

    const token = await createSessionToken(env);
    return jsonResponse(
      { authenticated: true },
      200,
      { 'Set-Cookie': buildCookieHeader(token, url, SESSION_TTL_SEC) }
    );
  }

  // Logout
  if (path === '/api/auth/logout' && method === 'POST') {
    return jsonResponse(
      { authenticated: false },
      200,
      { 'Set-Cookie': buildCookieHeader('', url, 0) }
    );
  }

  // Public slug check (boolean only — never leaks destination URL)
  if (path.startsWith('/api/slug-check/') && method === 'GET') {
    const slug = decodeURIComponent(path.slice('/api/slug-check/'.length));
    const check = validateSlug(slug);
    if (!check.valid || !check.slug) {
      return jsonResponse({
        slug,
        available: false,
        reason: check.reason || 'invalid',
        message: check.error || 'Geçersiz slug.',
      });
    }
    const existing = await env.DB.prepare('SELECT id FROM links WHERE id = ?')
      .bind(check.slug)
      .first<{ id: string }>();
    return jsonResponse({
      slug: check.slug,
      available: !existing,
      reason: existing ? 'taken' : 'available',
      message: existing ? 'Bu özel slug zaten alınmış.' : 'Bu slug kullanılabilir.',
    });
  }

  // Require session for all link management endpoints
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse(
      { error: 'AUTH_REQUIRED', message: 'Bu işlem için önce yönetici girişi yapmalısınız.' },
      401
    );
  }

  // GET /api/links
  if (path === '/api/links' && method === 'GET') {
    const { results: links } = await env.DB.prepare(
      'SELECT * FROM links ORDER BY created_at DESC'
    ).all<LinkRow>();

    const sinceDate = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const { results: dailyRows } = await env.DB.prepare(
      'SELECT link_id, day, clicks FROM daily_clicks WHERE day >= ?'
    )
      .bind(sinceDate)
      .all<DailyRow>();

    const dailyByLink = new Map<string, Record<string, number>>();
    for (const d of dailyRows || []) {
      let bucket = dailyByLink.get(d.link_id);
      if (!bucket) {
        bucket = {};
        dailyByLink.set(d.link_id, bucket);
      }
      bucket[d.day] = Number(d.clicks || 0);
    }

    const payload = (links || []).map((row) => serializeLink(row, dailyByLink.get(row.id) || {}));
    return jsonResponse(payload);
  }

  // POST /api/links
  if (path === '/api/links' && method === 'POST') {
    const body = await readJsonBody(request);
    if (!body) {
      return jsonResponse({ error: 'INVALID_BODY', message: 'Geçersiz istek gövdesi.' }, 400);
    }

    const urlCheck = normalizeAndValidateUrl(body.originalUrl);
    if (!urlCheck.valid || !urlCheck.url) {
      return jsonResponse({ error: 'INVALID_URL', message: urlCheck.error }, 400);
    }

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : '';
    const redirectCode = Number(body.redirectCode) === 301 ? 301 : 302;
    const qrColor =
      typeof body.qrColor === 'string' && HEX_COLOR_REGEX.test(body.qrColor)
        ? body.qrColor
        : '#06B6D4';
    const qrBg =
      typeof body.qrBg === 'string' &&
      (body.qrBg === 'transparent' || HEX_COLOR_REGEX.test(body.qrBg))
        ? body.qrBg
        : '#FFFFFF';

    const rawSlug = typeof body.shortSlug === 'string' ? body.shortSlug.trim() : '';
    const hasCustomSlug = rawSlug.length > 0;
    const now = new Date().toISOString();

    if (hasCustomSlug) {
      const slugCheck = validateSlug(rawSlug);
      if (!slugCheck.valid || !slugCheck.slug) {
        return jsonResponse(
          {
            error: slugCheck.reason === 'reserved' ? 'RESERVED_SLUG' : 'INVALID_SLUG',
            message: slugCheck.error,
          },
          400
        );
      }
      const slug = slugCheck.slug;
      try {
        await env.DB.prepare(
          `INSERT INTO links (id, original_url, short_slug, title, clicks, is_active, redirect_code, created_at, updated_at, last_clicked_at, qr_color, qr_bg)
           VALUES (?, ?, ?, ?, 0, 1, ?, ?, ?, '', ?, ?)`
        )
          .bind(slug, urlCheck.url, slug, title, redirectCode, now, now, qrColor, qrBg)
          .run();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('UNIQUE') || msg.includes('constraint')) {
          return jsonResponse(
            {
              error: 'SLUG_TAKEN',
              message: `"${slug}" kısa kodu zaten kullanılıyor. Lütfen başka bir özel ad seçin.`,
            },
            409
          );
        }
        throw err;
      }

      return jsonResponse(
        serializeLink(
          {
            id: slug,
            original_url: urlCheck.url,
            short_slug: slug,
            title,
            clicks: 0,
            is_active: 1,
            redirect_code: redirectCode,
            created_at: now,
            updated_at: now,
            last_clicked_at: '',
            qr_color: qrColor,
            qr_bg: qrBg,
          },
          {}
        ),
        201
      );
    }

    // Random slug with collision retries
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const candidate = generateSlug(attempt >= 4 ? 7 : 6);
      if (RESERVED_SLUGS.has(candidate.toLowerCase())) continue;
      try {
        await env.DB.prepare(
          `INSERT INTO links (id, original_url, short_slug, title, clicks, is_active, redirect_code, created_at, updated_at, last_clicked_at, qr_color, qr_bg)
           VALUES (?, ?, ?, ?, 0, 1, ?, ?, ?, '', ?, ?)`
        )
          .bind(candidate, urlCheck.url, candidate, title, redirectCode, now, now, qrColor, qrBg)
          .run();

        return jsonResponse(
          serializeLink(
            {
              id: candidate,
              original_url: urlCheck.url,
              short_slug: candidate,
              title,
              clicks: 0,
              is_active: 1,
              redirect_code: redirectCode,
              created_at: now,
              updated_at: now,
              last_clicked_at: '',
              qr_color: qrColor,
              qr_bg: qrBg,
            },
            {}
          ),
          201
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('UNIQUE') || msg.includes('constraint')) continue;
        throw err;
      }
    }

    return jsonResponse(
      { error: 'SLUG_GENERATION_FAILED', message: 'Benzersiz kısa kod üretilemedi.' },
      503
    );
  }

  // PATCH /api/links/:slug
  if (path.startsWith('/api/links/') && method === 'PATCH') {
    const slug = decodeURIComponent(path.slice('/api/links/'.length));
    const existing = await env.DB.prepare('SELECT * FROM links WHERE id = ?')
      .bind(slug)
      .first<LinkRow>();
    if (!existing) {
      return jsonResponse({ error: 'NOT_FOUND', message: 'Bağlantı bulunamadı.' }, 404);
    }

    const body = await readJsonBody(request);
    if (!body) {
      return jsonResponse({ error: 'INVALID_BODY', message: 'Geçersiz istek gövdesi.' }, 400);
    }

    let originalUrl = existing.original_url;
    if (body.originalUrl !== undefined) {
      const urlCheck = normalizeAndValidateUrl(body.originalUrl);
      if (!urlCheck.valid || !urlCheck.url) {
        return jsonResponse({ error: 'INVALID_URL', message: urlCheck.error }, 400);
      }
      originalUrl = urlCheck.url;
    }

    const title =
      body.title !== undefined && typeof body.title === 'string'
        ? body.title.trim().slice(0, 100)
        : existing.title;
    const isActive =
      body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.is_active;
    const redirectCode =
      body.redirectCode !== undefined
        ? Number(body.redirectCode) === 301
          ? 301
          : 302
        : existing.redirect_code;
    const qrColor =
      typeof body.qrColor === 'string' && HEX_COLOR_REGEX.test(body.qrColor)
        ? body.qrColor
        : existing.qr_color;
    const qrBg =
      typeof body.qrBg === 'string' &&
      (body.qrBg === 'transparent' || HEX_COLOR_REGEX.test(body.qrBg))
        ? body.qrBg
        : existing.qr_bg;
    const updatedAt = new Date().toISOString();

    await env.DB.prepare(
      `UPDATE links
       SET original_url = ?, title = ?, is_active = ?, redirect_code = ?, qr_color = ?, qr_bg = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(originalUrl, title, isActive, redirectCode, qrColor, qrBg, updatedAt, slug)
      .run();

    const dailyMap = await loadDailyMap(env.DB, slug);
    return jsonResponse(
      serializeLink(
        {
          ...existing,
          original_url: originalUrl,
          title,
          is_active: isActive,
          redirect_code: redirectCode,
          qr_color: qrColor,
          qr_bg: qrBg,
          updated_at: updatedAt,
        },
        dailyMap
      )
    );
  }

  // DELETE /api/links/:slug
  if (path.startsWith('/api/links/') && method === 'DELETE') {
    const slug = decodeURIComponent(path.slice('/api/links/'.length));
    await env.DB.batch([
      env.DB.prepare('DELETE FROM daily_clicks WHERE link_id = ?').bind(slug),
      env.DB.prepare('DELETE FROM links WHERE id = ?').bind(slug),
    ]);
    return jsonResponse({ deleted: true, id: slug });
  }

  return jsonResponse({ error: 'NOT_FOUND', message: 'API uç noktası bulunamadı.' }, 404);
}

async function handleRedirect(env: Env, slug: string): Promise<Response> {
  if (!slug || slug.includes('.') || !SLUG_REGEX.test(slug) || RESERVED_SLUGS.has(slug.toLowerCase())) {
    return renderStatusPage({
      status: 404,
      codeLabel: 'HTTP 404',
      title: 'Bağlantı bulunamadı',
      message: 'Aradığınız kısa bağlantı mevcut değil veya silinmiş olabilir.',
      slug,
    });
  }

  const row = await env.DB.prepare(
    'SELECT id, original_url, is_active, redirect_code FROM links WHERE id = ?'
  )
    .bind(slug)
    .first<Pick<LinkRow, 'id' | 'original_url' | 'is_active' | 'redirect_code'>>();

  if (!row) {
    return renderStatusPage({
      status: 404,
      codeLabel: 'HTTP 404',
      title: 'Bağlantı bulunamadı',
      message: 'Aradığınız kısa bağlantı mevcut değil veya silinmiş olabilir.',
      slug,
    });
  }

  if (row.is_active !== 1) {
    return renderStatusPage({
      status: 410,
      codeLabel: 'HTTP 410 · PASİF',
      title: 'Bu bağlantı şu an pasif',
      message: 'Bağlantı sahibi bu kısa linki geçici olarak devre dışı bıraktı.',
      slug,
    });
  }

  const targetCheck = normalizeAndValidateUrl(row.original_url);
  if (!targetCheck.valid || !targetCheck.url) {
    return renderStatusPage({
      status: 400,
      codeLabel: 'HTTP 400',
      title: 'Geçersiz hedef adres',
      message: 'Bu kısa bağlantının yönlendirdiği hedef adres doğrulanamadı.',
      slug,
    });
  }

  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);

  await env.DB.batch([
    env.DB.prepare('UPDATE links SET clicks = clicks + 1, last_clicked_at = ? WHERE id = ?').bind(
      nowIso,
      slug
    ),
    env.DB.prepare(
      `INSERT INTO daily_clicks (link_id, day, clicks)
       VALUES (?, ?, 1)
       ON CONFLICT(link_id, day) DO UPDATE SET clicks = clicks + 1`
    ).bind(slug, todayKey),
  ]);

  const statusCode = Number(row.redirect_code) === 301 ? 301 : 302;
  return withSecurityHeaders(
    new Response(null, {
      status: statusCode,
      headers: {
        Location: targetCheck.url,
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        Pragma: 'no-cache',
        Expires: '0',
      },
    })
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    try {
      if (pathname === '/healthz') {
        return jsonResponse({ status: 'ok', runtime: 'cloudflare-workers' });
      }

      if (pathname.startsWith('/api/')) {
        return await handleApi(request, env, url);
      }

      // Root SPA entry
      if (pathname === '/' || pathname === '/index.html') {
        const assetUrl = new URL('/index.html', url.origin);
        const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString(), request));
        return withSecurityHeaders(assetRes);
      }

      // Static bundled assets (Vite output under /assets/ or files with extension)
      const isStaticAsset =
        pathname.startsWith('/assets/') ||
        pathname === '/favicon.ico' ||
        pathname === '/robots.txt' ||
        pathname === '/sitemap.xml' ||
        pathname === '/manifest.json';

      if (isStaticAsset) {
        return withSecurityHeaders(await env.ASSETS.fetch(request));
      }

      // Optional /s/:slug alias
      if (pathname.startsWith('/s/')) {
        const slug = decodeURIComponent(pathname.slice(3).replace(/\/+$/, ''));
        return await handleRedirect(env, slug);
      }

      // Single-segment short slug /:slug
      const trimmed = pathname.slice(1).replace(/\/+$/, '');
      if (trimmed && !trimmed.includes('/')) {
        return await handleRedirect(env, decodeURIComponent(trimmed));
      }

      return renderStatusPage({
        status: 404,
        codeLabel: 'HTTP 404',
        title: 'Sayfa bulunamadı',
        message: 'Aradığınız adres ArtLink üzerinde mevcut değil.',
      });
    } catch (err) {
      console.error('Worker error:', err);
      if (pathname.startsWith('/api/')) {
        return jsonResponse(
          { error: 'INTERNAL_ERROR', message: 'Sunucu hatası oluştu. Lütfen tekrar deneyin.' },
          500
        );
      }
      return renderStatusPage({
        status: 500,
        codeLabel: 'HTTP 500',
        title: 'Geçici bir hata oluştu',
        message: 'Lütfen birkaç saniye sonra tekrar deneyin.',
      });
    }
  },
};
