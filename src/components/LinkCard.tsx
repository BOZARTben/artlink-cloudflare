import { useEffect, useState } from 'react';
import {
  BarChart2,
  Check,
  Clock,
  Copy,
  CornerDownRight,
  ExternalLink,
  Pencil,
  QrCode,
  Trash2,
} from 'lucide-react';
import { ShortLink } from '../types';
import {
  buildDailySeries,
  formatNumber,
  formatRelativeTime,
  formatShortUrlDisplay,
  getShortUrl,
} from '../utils/validation';
import { MiniSparkline } from './AnalyticsChart';

interface LinkCardProps {
  link: ShortLink;
  onCopy: (text: string, slug: string) => void;
  onOpenQr: (link: ShortLink) => void;
  onOpenAnalytics: (link: ShortLink) => void;
  onEdit: (link: ShortLink) => void;
  onToggleActive: (link: ShortLink) => void;
  onDelete: (link: ShortLink) => void;
}

export function LinkCard({
  link,
  onCopy,
  onOpenQr,
  onOpenAnalytics,
  onEdit,
  onToggleActive,
  onDelete,
}: LinkCardProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = window.setTimeout(() => setConfirmDelete(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirmDelete]);

  function handleCopy() {
    onCopy(getShortUrl(link.shortSlug), link.shortSlug);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  function handleDeleteClick() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setConfirmDelete(false);
    onDelete(link);
  }

  const sparkline = buildDailySeries(link.dailyClicks, 7);

  return (
    <article className={`link-card ${link.isActive ? '' : 'inactive'}`}>
      <div className="link-card-top">
        <div className="link-identity">
          <div className="link-badges-row">
            <span className={`status-badge ${link.isActive ? 'active' : 'inactive'}`}>
              <span className="status-dot" />
              {link.isActive ? 'Aktif' : 'Pasif'}
            </span>
            <span className={`code-badge ${link.redirectCode === 301 ? 'permanent' : ''}`}>
              HTTP {link.redirectCode}
            </span>
            {link.title && <span className="link-title">{link.title}</span>}
          </div>

          <div className="short-url-row">
            <a
              href={`/${link.shortSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="short-url-link"
              title="Kısa linki yeni sekmede aç"
            >
              <span>{formatShortUrlDisplay(link.shortSlug)}</span>
              <ExternalLink size={13} />
            </a>
          </div>

          <a
            href={link.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="original-url"
            title={link.originalUrl}
          >
            <CornerDownRight size={13} style={{ flexShrink: 0, color: '#64748B' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {link.originalUrl}
            </span>
          </a>
        </div>

        <div className="link-metrics">
          <div className="sparkline-wrap">
            <MiniSparkline data={sparkline} />
            <span className="sparkline-caption">7 günlük eğilim</span>
          </div>

          <div className="click-stat">
            <span className="click-count">{formatNumber(link.clicks)}</span>
            <span className="click-label">tıklama</span>
          </div>
        </div>
      </div>

      <div className="link-card-actions">
        <span className="meta-time" title={`Oluşturma: ${link.createdAt}`}>
          <Clock size={13} />
          <span>Son tıklama: {formatRelativeTime(link.lastClickedAt)}</span>
        </span>

        <div className="action-btns">
          <button
            type="button"
            className={`icon-action-btn ${copied ? 'cyan' : ''}`}
            onClick={handleCopy}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
          </button>

          <button
            type="button"
            className="icon-action-btn"
            onClick={() => onOpenQr(link)}
          >
            <QrCode size={14} />
            <span>QR Kod</span>
          </button>

          <button
            type="button"
            className="icon-action-btn"
            onClick={() => onOpenAnalytics(link)}
          >
            <BarChart2 size={14} />
            <span>Analitik</span>
          </button>

          <button
            type="button"
            className="icon-action-btn"
            onClick={() => onEdit(link)}
            aria-label="Bağlantıyı düzenle"
            title="Düzenle"
          >
            <Pencil size={14} />
          </button>

          <button
            type="button"
            className="switch-btn"
            onClick={() => onToggleActive(link)}
            role="switch"
            aria-checked={link.isActive}
            title={link.isActive ? 'Bağlantıyı pasif yap' : 'Bağlantıyı aktif yap'}
          >
            <span className={`switch-track ${link.isActive ? 'on' : ''}`}>
              <span className="switch-thumb" />
            </span>
          </button>

          <button
            type="button"
            className={`icon-action-btn ${confirmDelete ? 'confirm-delete' : 'danger'}`}
            onClick={handleDeleteClick}
            title={confirmDelete ? 'Silmek için tekrar tıklayın' : 'Bağlantıyı sil'}
          >
            <Trash2 size={14} />
            {confirmDelete && <span>Sil?</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
