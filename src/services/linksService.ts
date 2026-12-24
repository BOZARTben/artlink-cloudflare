import { CreateLinkInput, ShortLink, UpdateLinkPatch } from '../types';

export interface ApiError extends Error {
  code?: string;
  status?: number;
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.message || fallbackMsg) as ApiError;
    err.code = payload.error;
    err.status = res.status;
    throw err;
  }
  return payload as T;
}

export async function getAuthStatus(): Promise<{ authenticated: boolean; configured: boolean }> {
  const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
  return parseJsonOrThrow(res, 'Oturum durumu kontrol edilemedi.');
}

export async function loginAdmin(password: string): Promise<{ authenticated: boolean }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonOrThrow(res, 'Giriş yapılamadı.');
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
  });
}

export async function fetchLinks(): Promise<ShortLink[]> {
  const res = await fetch('/api/links', { credentials: 'same-origin' });
  return parseJsonOrThrow(res, 'Bağlantılar yüklenemedi.');
}

export async function checkSlugAvailability(
  slug: string
): Promise<{ available: boolean; reason: string; message: string }> {
  const res = await fetch(`/api/slug-check/${encodeURIComponent(slug)}`);
  const data = await res.json();
  return {
    available: Boolean(data.available),
    reason: String(data.reason || ''),
    message: String(data.message || ''),
  };
}

export async function createShortLink(input: CreateLinkInput): Promise<ShortLink> {
  const res = await fetch('/api/links', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJsonOrThrow<ShortLink>(res, 'Bağlantı oluşturulamadı.');
}

export async function updateShortLink(slug: string, patch: UpdateLinkPatch): Promise<ShortLink> {
  const res = await fetch(`/api/links/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow<ShortLink>(res, 'Bağlantı güncellenemedi.');
}

export async function deleteShortLink(slug: string): Promise<void> {
  const res = await fetch(`/api/links/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  await parseJsonOrThrow(res, 'Bağlantı silinemedi.');
}
