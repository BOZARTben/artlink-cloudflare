import { Activity, BarChart3, Link2, MousePointerClick } from 'lucide-react';
import { ShortLink } from '../types';
import { aggregateDailyClicks, formatNumber } from '../utils/validation';
import { AnalyticsChart } from './AnalyticsChart';

interface StatsStripProps {
  links: ShortLink[];
}

export function StatsStrip({ links }: StatsStripProps) {
  const totalLinks = links.length;
  const activeLinks = links.filter((l) => l.isActive).length;
  const totalClicks = links.reduce((sum, l) => sum + (l.clicks || 0), 0);
  const topClicks = links.reduce((max, l) => Math.max(max, l.clicks || 0), 0);
  const series = aggregateDailyClicks(links, 14);
  const periodClicks = series.reduce((sum, p) => sum + p.clicks, 0);

  return (
    <section className="stats-section" aria-label="Genel İstatistikler">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">Toplam Link</span>
            <span className="kpi-icon">
              <Link2 size={15} />
            </span>
          </div>
          <div className="kpi-value">{formatNumber(totalLinks)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">Aktif Link</span>
            <span className="kpi-icon">
              <Activity size={15} />
            </span>
          </div>
          <div className="kpi-value">{formatNumber(activeLinks)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">Toplam Tıklama</span>
            <span className="kpi-icon orange">
              <MousePointerClick size={15} />
            </span>
          </div>
          <div className="kpi-value">{formatNumber(totalClicks)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-label">Rekor Link</span>
            <span className="kpi-icon">
              <BarChart3 size={15} />
            </span>
          </div>
          <div className="kpi-value">{formatNumber(topClicks)}</div>
        </div>
      </div>

      <div className="overview-chart-card">
        <div className="overview-chart-head">
          <span className="overview-chart-title">Son 14 Günlük Tıklanma</span>
          <span className="overview-chart-sub">{formatNumber(periodClicks)} tıklama</span>
        </div>
        <AnalyticsChart data={series} height={138} compact />
      </div>
    </section>
  );
}
