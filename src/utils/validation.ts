import { DailyPoint, ShortLink } from '../types';

export const SLUG_REGEX = /^[a-zA-Z0-9_-]{3,40}$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const RESERVED_SLUGS = new Set([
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

const BASE62 = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generateRandomSlug(length = 6): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += BASE62[bytes[i] % BASE62.length];
  }
  return result;
}

export function validateUrlInput(raw: string): { valid: boolean; normalized?: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Lütfen kısaltılacak bir URL yapıştırın.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL uzunluğu 2048 karakteri geçemez.' };
  }
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch && !['http', 'https'].includes(schemeMatch[1].toLowerCase())) {
    return { valid: false, error: 'Yalnızca http:// ve https:// ile başlayan adresler desteklenir.' };
  }
  const candidate = schemeMatch ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'Yalnızca http:// ve https:// adresleri geçerlidir.' };
    }
    if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
      return { valid: false, error: 'Geçerli bir alan adı girin (ör. https://bozart.fun/portfolyo).' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, error: 'Geçersiz URL formatı. Örnek: https://ornek.com/sayfa' };
  }
}

export function validateSlugInput(raw: string): { valid: boolean; slug?: string; error?: string } {
  const slug = raw.trim();
  if (!slug) {
    return { valid: true, slug: '' };
  }
  if (slug.length < 3 || slug.length > 40) {
    return { valid: false, error: 'Özel slug 3 ile 40 karakter arasında olmalıdır.' };
  }
  if (!SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      error: 'Sadece İngilizce harf, rakam, tire (-) ve alt çizgi (_) kullanabilirsiniz.',
    };
  }
  if (RESERVED_SLUGS.has(slug.toLowerCase())) {
    return { valid: false, error: 'Bu özel ad sistem için ayrılmış. Başka bir slug deneyin.' };
  }
  return { valid: true, slug };
}

export function getShortUrl(slug: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/${slug}`;
}

export function formatShortUrlDisplay(slug: string): string {
  if (typeof window === 'undefined') return slug;
  return `${window.location.host}/${slug}`;
}

export function getDomainLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('tr-TR').format(n);
}

export function formatRelativeTime(iso: string): string {
  if (!iso) return 'Henüz tıklanmadı';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return 'Az önce';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} sa önce`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} gün önce`;
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatFullDate(iso: string): string {
  if (!iso) return 'Henüz yok';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function buildDailySeries(
  dailyClicks: Record<string, number> | undefined,
  days = 14
): DailyPoint[] {
  const safeMap = dailyClicks || {};
  const out: DailyPoint[] = [];
  const today = new Date();
  const shortMonth = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short' });
  const dayOnly = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: '2-digit' });

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const dateKey = d.toISOString().slice(0, 10);
    out.push({
      dateKey,
      label: shortMonth.format(d),
      shortLabel: dayOnly.format(d),
      clicks: Number(safeMap[dateKey] || 0),
    });
  }
  return out;
}

export function aggregateDailyClicks(links: ShortLink[], days = 14): DailyPoint[] {
  const combined: Record<string, number> = {};
  for (const link of links) {
    const map = link.dailyClicks || {};
    for (const [k, v] of Object.entries(map)) {
      combined[k] = (combined[k] || 0) + Number(v || 0);
    }
  }
  return buildDailySeries(combined, days);
}
