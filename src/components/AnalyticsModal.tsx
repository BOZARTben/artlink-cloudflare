import { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { ShortLink } from '../types';
import {
  buildDailySeries,
  formatFullDate,
  formatNumber,
  formatRelativeTime,
  formatShortUrlDisplay,
} from '../utils/validation';
import { AnalyticsChart } from './AnalyticsChart';

interface AnalyticsModalProps {
  link: ShortLink;
  onClose: () => void;
}

export function AnalyticsModal({ link, onClose }: AnalyticsModalProps) {
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const series = buildDailySeries(link.dailyClicks, range);
  const periodSum = series.reduce((acc, p) => acc + p.clicks, 0);
  const peak = series.reduce(
    (best, p) => (p.clicks > best.clicks ? p : best),
    series[0] || { label: '—', clicks: 0 }
  );

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analytics-modal-title"
      onClick={onClose}
    >
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="analytics-modal-title">Tıklanma Analitiği</h3>
            <a
              href={`/${link.shortSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 4,
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
                color: '#22D3EE',
              }}
            >
              <span>{formatShortUrlDisplay(link.shortSlug)}</span>
              <ExternalLink size={12} />
            </a>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="analytics-summary-grid">
            <div className="mini-stat">
              <span>Toplam Tıklama</span>
              <strong style={{ color: '#22D3EE' }}>{formatNumber(link.clicks)}</strong>
            </div>
            <div className="mini-stat">
              <span>Son {range} Gün</span>
              <strong>{formatNumber(periodSum)}</strong>
            </div>
            <div className="mini-stat">
              <span>Zirve Gün</span>
              <strong style={{ color: peak.clicks > 0 ? '#F97316' : undefined }}>
                {peak.clicks > 0 ? `${peak.label} (${peak.clicks})` : '—'}
              </strong>
            </div>
            <div className="mini-stat">
              <span>Son Tıklama</span>
              <strong style={{ fontSize: 12.5 }}>{formatRelativeTime(link.lastClickedAt)}</strong>
            </div>
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <span className="field-label">Günlük Zaman Çizelgesi</span>
              <div className="filter-pills">
                {([7, 14, 30] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    className={range === days ? 'active' : ''}
                    onClick={() => setRange(days)}
                  >
                    {days}G
                  </button>
                ))}
              </div>
            </div>
            <div className="chart-container">
              <AnalyticsChart data={series} height={210} />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 12.5,
              color: 'var(--ink-muted)',
            }}
          >
            <span>Oluşturma: {formatFullDate(link.createdAt)}</span>
            <span>Son Tıklama: {formatFullDate(link.lastClickedAt)}</span>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Günlük Tıklama</th>
                </tr>
              </thead>
              <tbody>
                {[...series].reverse().map((row) => (
                  <tr key={row.dateKey}>
                    <td>{row.label}</td>
                    <td style={{ color: row.clicks > 0 ? '#22D3EE' : '#64748B' }}>
                      {formatNumber(row.clicks)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
