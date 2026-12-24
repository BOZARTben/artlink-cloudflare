import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  QrCode,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { ShortLink, ToastType } from '../types';
import { ApiError, checkSlugAvailability, createShortLink } from '../services/linksService';
import {
  formatShortUrlDisplay,
  generateRandomSlug,
  getShortUrl,
  validateSlugInput,
  validateUrlInput,
} from '../utils/validation';

interface ShortenerFormProps {
  authenticated: boolean;
  onRequireLogin: () => void;
  onToast: (type: ToastType, title: string, description?: string) => void;
  onCreated: (link: ShortLink) => void;
  onOpenQr: (link: ShortLink) => void;
}

type SlugStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function ShortenerForm({
  authenticated,
  onRequireLogin,
  onToast,
  onCreated,
  onOpenQr,
}: ShortenerFormProps) {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [title, setTitle] = useState('');
  const [redirectCode, setRedirectCode] = useState<301 | 302>(302);
  const [submitting, setSubmitting] = useState(false);
  const [urlError, setUrlError] = useState(false);

  const [slugStatus, setSlugStatus] = useState<SlugStatus>('idle');
  const [slugHint, setSlugHint] = useState('');
  const [lastCreated, setLastCreated] = useState<ShortLink | null>(null);
  const [copiedBanner, setCopiedBanner] = useState(false);

  const hostPrefix = typeof window !== 'undefined' ? `${window.location.host}/` : 'artlink/';

  useEffect(() => {
    const trimmed = customSlug.trim();
    if (!trimmed) {
      setSlugStatus('idle');
      setSlugHint('');
      return;
    }
    const localCheck = validateSlugInput(trimmed);
    if (!localCheck.valid) {
      setSlugStatus('invalid');
      setSlugHint(localCheck.error || 'Geçersiz slug.');
      return;
    }

    setSlugStatus('checking');
    setSlugHint('Kontrol ediliyor...');
    const timer = window.setTimeout(async () => {
      try {
        const res = await checkSlugAvailability(trimmed);
        if (res.available) {
          setSlugStatus('available');
          setSlugHint('Kullanılabilir');
        } else if (res.reason === 'taken') {
          setSlugStatus('taken');
          setSlugHint('Zaten alınmış');
        } else {
          setSlugStatus('invalid');
          setSlugHint(res.message || 'Geçersiz');
        }
      } catch {
        setSlugStatus('idle');
        setSlugHint('');
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [customSlug]);

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setOriginalUrl(text.trim());
        setUrlError(false);
      }
    } catch {
      onToast('warning', 'Pano okunamadı', 'URL adresini doğrudan Ctrl+V ile yapıştırabilirsiniz.');
    }
  }

  function handleRandomSlug() {
    setCustomSlug(generateRandomSlug(6));
  }

  async function handleCopyBanner() {
    if (!lastCreated) return;
    try {
      await navigator.clipboard.writeText(getShortUrl(lastCreated.shortSlug));
      setCopiedBanner(true);
      onToast('success', 'Bağlantı kopyalandı', formatShortUrlDisplay(lastCreated.shortSlug));
      window.setTimeout(() => setCopiedBanner(false), 1800);
    } catch {
      onToast('error', 'Kopyalanamadı', 'Lütfen bağlantıyı manuel seçip kopyalayın.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const urlCheck = validateUrlInput(originalUrl);
    if (!urlCheck.valid || !urlCheck.normalized) {
      setUrlError(true);
      onToast('error', 'Geçersiz URL formatı', urlCheck.error);
      return;
    }
    setUrlError(false);

    const slugCheck = validateSlugInput(customSlug);
    if (!slugCheck.valid) {
      onToast('error', 'Geçersiz özel takma ad', slugCheck.error);
      return;
    }

    if (slugStatus === 'taken') {
      onToast(
        'error',
        'Bu kısa kod zaten alınmış',
        `"${customSlug.trim()}" başka bir bağlantı tarafından kullanılıyor. Farklı bir takma ad seçin.`
      );
      return;
    }

    if (!authenticated) {
      onToast('info', 'Giriş yapmanız gerekiyor', 'Kısa link kaydetmek için yönetici şifrenizi girin.');
      onRequireLogin();
      return;
    }

    setSubmitting(true);
    try {
      const created = await createShortLink({
        originalUrl: urlCheck.normalized,
        shortSlug: slugCheck.slug || undefined,
        title: title.trim() || undefined,
        redirectCode,
      });

      setLastCreated(created);
      onCreated(created);
      setOriginalUrl('');
      setCustomSlug('');
      setTitle('');
      setSlugStatus('idle');
      setSlugHint('');

      try {
        await navigator.clipboard.writeText(getShortUrl(created.shortSlug));
        onToast(
          'success',
          'Kısa link oluşturuldu ve kopyalandı!',
          formatShortUrlDisplay(created.shortSlug)
        );
      } catch {
        onToast('success', 'Kısa link oluşturuldu!', formatShortUrlDisplay(created.shortSlug));
      }
    } catch (err) {
      const errorObj = err as ApiError;
      if (errorObj.status === 401) {
        onRequireLogin();
        onToast('warning', 'Oturum süresi doldu', 'Lütfen tekrar giriş yapın.');
      } else if (errorObj.code === 'SLUG_TAKEN' || errorObj.status === 409) {
        setSlugStatus('taken');
        setSlugHint('Zaten alınmış');
        onToast('error', 'Özel slug kullanımda', errorObj.message);
      } else {
        onToast('error', 'Bağlantı oluşturulamadı', errorObj.message || 'Bir hata oluştu.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="shortener-panel" aria-label="Link Kısaltma Paneli">
      <form onSubmit={handleSubmit} noValidate>
        <div className="url-input-row">
          <div className={`input-shell ${urlError ? 'error' : ''}`}>
            <span className="input-icon">
              <Link2 size={18} />
            </span>
            <input
              id="input-original-url"
              type="url"
              className="input-field"
              placeholder="Uzun URL adresini buraya yapıştırın (ör. https://bozart.fun/portfolyo)"
              value={originalUrl}
              onChange={(e) => {
                setOriginalUrl(e.target.value);
                if (urlError) setUrlError(false);
              }}
              autoComplete="off"
              maxLength={2048}
            />
            <button type="button" className="paste-btn" onClick={handlePaste} title="Panodan yapıştır">
              Yapıştır
            </button>
          </div>

          <button id="btn-shorten" type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={17} className="spin" />
                <span>Oluşturuluyor...</span>
              </>
            ) : (
              <>
                <Sparkles size={17} />
                <span>Kısalt</span>
              </>
            )}
          </button>
        </div>

        <div className="options-grid">
          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="input-custom-slug" className="field-label">
                Özel Takma Ad (opsiyonel)
              </label>
              {slugStatus !== 'idle' && (
                <span className={`slug-status ${slugStatus}`}>
                  {slugStatus === 'checking' && <Loader2 size={11} className="spin" />}
                  {slugHint}
                </span>
              )}
            </div>
            <div
              className={`input-shell ${
                slugStatus === 'taken' || slugStatus === 'invalid'
                  ? 'error'
                  : slugStatus === 'available'
                    ? 'valid'
                    : ''
              }`}
            >
              <span className="slug-prefix" title={hostPrefix}>
                {hostPrefix}
              </span>
              <input
                id="input-custom-slug"
                type="text"
                className="input-field mono"
                style={{ paddingLeft: 2 }}
                placeholder="portfolyo"
                value={customSlug}
                onChange={(e) => setCustomSlug(e.target.value.replace(/\s+/g, ''))}
                maxLength={40}
                autoComplete="off"
              />
              <button
                id="btn-random-slug"
                type="button"
                className="gen-btn"
                onClick={handleRandomSlug}
                title="Rastgele 6 karakterli kod üret"
              >
                <Shuffle size={12} />
                <span>Rastgele</span>
              </button>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="input-link-title" className="field-label">
              Başlık / Not (opsiyonel)
            </label>
            <div className="input-shell">
              <input
                id="input-link-title"
                type="text"
                className="input-field"
                style={{ paddingLeft: 14 }}
                placeholder="Örn: 2026 Portfolyo Sunumu"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
              />
            </div>
          </div>

          <div className="field-group">
            <span
              className="field-label"
              title="302 her tıklamayı güvenilir sayar; 301 tarayıcıda önbelleklenebilir."
            >
              Yönlendirme
            </span>
            <div className="code-toggle" role="group" aria-label="HTTP Yönlendirme Kodu">
              <button
                type="button"
                className={redirectCode === 302 ? 'active' : ''}
                onClick={() => setRedirectCode(302)}
                title="Geçici yönlendirme (Önerilen)"
              >
                302
              </button>
              <button
                type="button"
                className={redirectCode === 301 ? 'active' : ''}
                onClick={() => setRedirectCode(301)}
                title="Kalıcı yönlendirme"
              >
                301
              </button>
            </div>
          </div>
        </div>
      </form>

      {lastCreated && (
        <div className="created-banner">
          <div className="created-info">
            <span className="created-label">Hazır & Aktif Kısa Link</span>
            <a
              href={`/${lastCreated.shortSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="created-url"
            >
              {formatShortUrlDisplay(lastCreated.shortSlug)}
            </a>
          </div>
          <div className="created-actions">
            <button type="button" className="secondary-btn" onClick={handleCopyBanner}>
              {copiedBanner ? <Check size={14} color="#22D3EE" /> : <Copy size={14} />}
              <span>{copiedBanner ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>
            <button type="button" className="secondary-btn" onClick={() => onOpenQr(lastCreated)}>
              <QrCode size={14} />
              <span>QR Kod</span>
            </button>
            <a
              href={`/${lastCreated.shortSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="secondary-btn"
            >
              <ExternalLink size={14} />
              <span>Aç</span>
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
