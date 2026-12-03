import type { CSSProperties } from 'react';
import { usePlatformPulse, type PlatformPulseRow } from '../../hooks/useDashboard';
import { INTENT_CONFIG, type PlatformDef } from '../../config/intentConfig';
import { useFilterDispatch } from '../../context/FilterContext';

function fmtVolume(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return String(n);
}

function platformCfg(p: string): Partial<PlatformDef> {
  return (INTENT_CONFIG.platforms as Record<string, PlatformDef>)[p] ?? {};
}

/** `intentConfig.ts` stores logos as `images/…`; resolve them from the site root. */
function logoUrl(logo?: string): string | undefined {
  if (!logo) return undefined;
  return logo.startsWith('/') || /^https?:\/\//.test(logo) ? logo : `/${logo}`;
}

/**
 * Sparkline drawn as an inline SVG with a smoothed cubic-bezier path and a
 * gradient area fill — matches the visual language of nestle's canvas sparkline
 * in `platforms.js::_drawSparkline` without requiring imperative DOM access.
 */
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) return <div className="pc-sparkline" />;

  const W = 100;
  const H = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((v - min) / range) * (H - 4) - 2,
  }));

  // Smoothed line via horizontal-midpoint cubic bezier, mirroring the canvas version.
  let line = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const cpX = (pts[i - 1].x + pts[i].x) / 2;
    line += ` C ${cpX} ${pts[i - 1].y}, ${cpX} ${pts[i].y}, ${pts[i].x} ${pts[i].y}`;
  }
  const area = `${line} L ${pts[pts.length - 1].x} ${H} L ${pts[0].x} ${H} Z`;
  const gradId = `spark-grad-${color.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <svg
      className="pc-sparkline"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.33" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function PulseCard({ row }: { row: PlatformPulseRow }) {
  const dispatch = useFilterDispatch();
  const cfg = platformCfg(row.platform);
  const color = cfg.color || '#888';
  const bg = cfg.bg || color;
  const glow = cfg.glow || 'rgba(128,128,128,0.2)';
  const icon = cfg.icon || row.platform[0];
  const logo = logoUrl(cfg.logo);

  const delta = row.avg_delta ?? 0;
  const isHot = delta > 40;
  const isWarm = delta > 10 && !isHot;
  const heatClass = isHot ? 'hot' : isWarm ? 'warm' : 'cool';
  const heatLabel = isHot ? '🔥 HOT' : isWarm ? '↑ WARM' : '→ STEADY';
  const deltaSign = delta >= 0 ? '+' : '';
  const deltaClass = delta >= 0 ? 'positive' : 'negative';

  const intentA = row.awareness_pct ?? 0;
  const intentC = row.consideration_pct ?? 0;
  const intentP = row.purchase_pct ?? 0;

  const style = {
    '--platform-color': color,
    '--platform-glow': glow,
    cursor: 'pointer',
  } as CSSProperties;

  return (
    <div
      className={`platform-card${isHot ? ' hot' : ''}`}
      style={style}
      title={`Click to filter by ${row.platform}`}
      onClick={() => dispatch({ type: 'TOGGLE', facet: 'platform', value: row.platform })}
    >
      <div className="pc-header">
        <div className="pc-platform">
          <div className="pc-icon" style={{ background: logo ? '#fff' : bg }}>
            {logo
              ? <img src={logo} alt={row.platform} className="pc-icon-img" />
              : icon}
          </div>
          <div className="pc-name">{row.platform}</div>
        </div>
        <div className={`pc-heat ${heatClass}`}>{heatLabel}</div>
      </div>
      <div className="pc-volume">{fmtVolume(row.total_volume ?? 0)}</div>
      <div className={`pc-delta ${deltaClass}`}>
        {deltaSign}{delta.toFixed(1)}% vs prior period
      </div>
      <Sparkline data={row.weekly_trend ?? []} color={color} />
      {row.top_keywords?.length ? (
        <div className="pc-keywords">
          {row.top_keywords.slice(0, 3).map((k) => (
            <div key={k} className="pc-kw">{k}</div>
          ))}
        </div>
      ) : null}
      <div
        className="pc-intent-bar"
        title={`Intent mix: ${intentA}% awareness · ${intentC}% consideration · ${intentP}% purchase`}
      >
        <div className="pc-intent-seg" style={{ width: `${intentA}%`, background: '#8B5CF6' }} />
        <div className="pc-intent-seg" style={{ width: `${intentC}%`, background: '#3B82F6' }} />
        <div className="pc-intent-seg" style={{ width: `${intentP}%`, background: '#10B981' }} />
      </div>
    </div>
  );
}

export default function PlatformPulseCards() {
  const { data, isLoading, error } = usePlatformPulse();
  if (isLoading) return <div className="pc-status">Loading…</div>;
  if (error) return <div className="pc-status">Failed to load platform data.</div>;
  const rows = data?.rows ?? [];
  if (!rows.length) return <div className="pc-status">No data.</div>;

  return (
    <>
      {[...rows]
        .sort((a, b) => (b.total_volume ?? 0) - (a.total_volume ?? 0))
        .map((row) => <PulseCard key={row.platform} row={row} />)}
    </>
  );
}
