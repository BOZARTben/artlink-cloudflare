import { useState } from 'react';
import { DailyPoint } from '../types';
import { formatNumber } from '../utils/validation';

interface AnalyticsChartProps {
  data: DailyPoint[];
  height?: number;
  compact?: boolean;
}

export function AnalyticsChart({ data, height = 180, compact = false }: AnalyticsChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 620;
  const padLeft = compact ? 10 : 34;
  const padRight = compact ? 10 : 12;
  const padTop = 16;
  const padBottom = compact ? 22 : 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxClicks = Math.max(1, ...data.map((d) => d.clicks));
  const peakIdx = data.reduce(
    (best, curr, idx) => (curr.clicks > data[best].clicks ? idx : best),
    0
  );
  const hasAny = data.some((d) => d.clicks > 0);

  const slotW = innerW / Math.max(1, data.length);
  const barW = Math.max(6, Math.min(26, slotW * 0.58));

  const labelStep = data.length > 20 ? 5 : data.length > 12 ? 2 : 1;
  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {hovered && (
        <div
          className="chart-tooltip"
          style={compact ? { top: -8, right: 0, padding: '3px 8px', fontSize: 10.5 } : undefined}
        >
          {hovered.label}: <strong style={{ color: '#22D3EE' }}>{formatNumber(hovered.clicks)}</strong> tıklama
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="Zaman çizelgesi tıklanma grafiği"
        style={{ display: 'block', overflow: 'visible' }}
      >
        {/* Horizontal guide lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + innerH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              {!compact && (
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {Math.round(maxClicks * ratio)}
                </text>
              )}
            </g>
          );
        })}

        {/* Bars */}
        {data.map((point, idx) => {
          const cx = padLeft + idx * slotW + slotW / 2;
          const ratio = hasAny ? point.clicks / maxClicks : 0;
          const barH = point.clicks > 0 ? Math.max(4, ratio * innerH) : 2;
          const y = padTop + innerH - barH;
          const isPeak = hasAny && point.clicks > 0 && idx === peakIdx;
          const isHovered = hoveredIdx === idx;

          const fill = isHovered
            ? '#FFFFFF'
            : isPeak
              ? '#F97316'
              : point.clicks > 0
                ? '#06B6D4'
                : 'rgba(255,255,255,0.12)';

          return (
            <g
              key={point.dateKey}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Hit area */}
              <rect
                x={cx - slotW / 2}
                y={padTop}
                width={slotW}
                height={innerH + padBottom}
                fill="transparent"
              />
              <rect
                x={cx - barW / 2}
                y={y}
                width={barW}
                height={barH}
                rx={Math.min(5, barW / 2)}
                fill={fill}
                style={{ transition: 'fill 140ms ease, height 220ms ease, y 220ms ease' }}
              />
              {(idx % labelStep === 0 || idx === data.length - 1) && (
                <text
                  x={cx}
                  y={height - 6}
                  textAnchor="middle"
                  fill={isHovered ? '#FFFFFF' : '#64748B'}
                  fontSize={compact ? '9.5' : '10'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {point.shortLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface MiniSparklineProps {
  data: DailyPoint[];
}

export function MiniSparkline({ data }: MiniSparklineProps) {
  const w = 88;
  const h = 28;
  const max = Math.max(1, ...data.map((d) => d.clicks));
  const step = w / Math.max(1, data.length - 1);
  const points = data.map((d, i) => {
    const x = i * step;
    const y = h - 3 - (d.clicks / max) * (h - 7);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const hasClicks = data.some((d) => d.clicks > 0);
  const lastPoint = points[points.length - 1]?.split(',') || ['88', '25'];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke={hasClicks ? '#06B6D4' : 'rgba(255,255,255,0.16)'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(' ')}
      />
      <circle
        cx={lastPoint[0]}
        cy={lastPoint[1]}
        r={hasClicks ? 2.8 : 2}
        fill={hasClicks ? '#22D3EE' : 'rgba(255,255,255,0.28)'}
      />
    </svg>
  );
}
