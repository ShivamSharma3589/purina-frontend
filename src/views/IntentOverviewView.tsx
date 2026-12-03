
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { INTENT_CONFIG } from '../config/intentConfig';
import { fmtVolume } from '../lib/format';
import { useAccessibleSignals } from '../hooks/useSignals';

// ── Palette shared across all charts ─────────────────────────────
const PLATFORM_COLORS: Record<string, string> = {
  Google: '#4285F4', TikTok: '#FF0050', Amazon: '#FF9900',
  Pinterest: '#E60023', Instagram: '#833AB4', YouTube: '#FF0000', ChatGPT: '#10A37F',
};

const cfg = INTENT_CONFIG.chartDefaults;

// ── Types & endpoint shapes ──────────────────────────────────────
interface MonthlyRow {
  month: string; label: string; platform: string;
  volume_000s: number; is_forecast: boolean;
}
interface BrandShareRow { platform: string; nestle_share_pct: number }
interface MarketShareRow { brand: string; share_pct: number; is_nestle?: boolean }

type Filters = { brand: string; country: string; category: string };

function buildQS(f: Filters): string {
  const p = new URLSearchParams();
  if (f.country && f.country !== 'all') p.set('country', f.country);
  if (f.brand   && f.brand   !== 'all') p.set('brand',   f.brand);
  const s = p.toString();
  return s ? '?' + s : '';
}

function useOptionalEndpoint<T>(path: string, key: string, qs: string) {
  return useQuery<T[] | null>({
    queryKey: [key, qs],
    queryFn: async () => {
      try {
        const { data } = await api.get(path + qs);
        return (data?.rows?.length ? data.rows : null) as T[] | null;
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

// ── Fallback data (mirrors reference intent-overview.js) ─────────
const FALLBACK_YEARS = ['2019','2020','2022','2023','2024','2026','2027','2028'];
const FALLBACK_SERIES: { platform: string; data: number[] }[] = [
  { platform:'Google',    data:[1920,2100,2250,2350,2420,2480,2520,2560] },
  { platform:'TikTok',    data:[20,  180, 1050,1480,1850,2580,2920,3240] },
  { platform:'Amazon',    data:[450, 610, 820, 910, 1050,1140,1230,1310] },
  { platform:'Pinterest', data:[145, 190, 240, 260, 295, 310, 325, 340]  },
  { platform:'Instagram', data:[680, 920, 1180,1340,1480,1620,1740,1860] },
  { platform:'YouTube',   data:[310, 380, 460, 490, 545, 570, 595, 620]  },
  { platform:'ChatGPT',   data:[0,   0,   0,   95,  380, 1050,1450,1920] },
];

const FALLBACK_SHARE = {
  years: ['2019','2020','2021','2022','2023','2024','2025','2026F','2027F','2028F'],
  platforms: [
    { label:'Google',    color:'#4285F4', data:[67.5,58.4,44.2,33.5,27.5,23.8,21.5,19.5,17.9,16.5] },
    { label:'TikTok',    color:'#FF0050', data:[0.7, 5.0, 12.5,15.6,17.9,19.0,19.6,20.3,21.3,20.8] },
    { label:'Amazon',    color:'#FF9900', data:[15.8,17.0,14.5,12.2,11.0,10.0, 9.4, 9.0, 9.0, 8.4] },
    { label:'Pinterest', color:'#E60023', data:[5.1, 5.3, 4.4, 3.6, 3.1, 2.9,  2.6, 2.4, 2.4, 2.2] },
    { label:'Instagram', color:'#833AB4', data:[0,   0,   3.4, 6.2, 7.8, 8.6,  9.1, 9.6, 9.8, 9.9] },
    { label:'YouTube',   color:'#FF0000', data:[10.9,10.6,8.5, 6.8, 5.9, 5.3,  4.9, 4.5, 4.4, 4.0] },
    { label:'ChatGPT',   color:'#10A37F', data:[0,   0,   0,   0,   1.1, 3.9,  6.1, 8.3, 11.4,12.3] },
  ],
};

// ── Filter pill ──────────────────────────────────────────────────
function FilterPill({
  label, valueLabel, options, active, onSelect,
}: {
  label: string;
  valueLabel: string;
  options: { value: string; label: string }[];
  active: string;
  onSelect: (v: string) => void;
}) {
  return (
    <div className="co-filter-pill" tabIndex={0}>
      <span className="fpill-label">{label}</span>
      <span className="fpill-val">{valueLabel}</span>
      <span className="fpill-arrow">&#8964;</span>
      <div className="fpill-dropdown">
        {options.map(o => (
          <button
            key={o.value}
            type="button"
            className={`fpill-opt ${active === o.value ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(o.value);
              (e.currentTarget.closest('.co-filter-pill') as HTMLElement | null)?.blur();
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Chart-data builders ──────────────────────────────────────────
function useVolumeByChannel(monthly: MonthlyRow[] | null | undefined) {
  return useMemo(() => {
    let labels: string[];
    let series: { platform: string; data: number[]; isForecast: boolean[] }[];

    if (monthly && monthly.length) {
      const allMonths = Array.from(new Set(monthly.map(r => r.month))).sort();
      const platforms = Array.from(new Set(monthly.map(r => r.platform)));
      labels = allMonths.map(m => monthly.find(r => r.month === m)?.label ?? m);
      series = platforms.map(p => ({
        platform: p,
        isForecast: allMonths.map(m => monthly.find(r => r.platform === p && r.month === m)?.is_forecast ?? false),
        data: allMonths.map(m => {
          const r = monthly.find(x => x.platform === p && x.month === m);
          return r ? +r.volume_000s.toFixed(1) : 0;
        }),
      }));
    } else {
      labels = FALLBACK_YEARS;
      series = FALLBACK_SERIES.map(s => ({
        platform: s.platform,
        data: s.data,
        isForecast: s.data.map((_, i) => Number(FALLBACK_YEARS[i]) >= 2026),
      }));
    }

    const datasets = series.map(s => {
      const color = PLATFORM_COLORS[s.platform] ?? '#888';
      return {
        label: s.platform,
        data: s.data,
        backgroundColor: s.isForecast.map(f => (f ? color + '88' : color)),
        borderColor:     s.isForecast.map(f => (f ? color : 'transparent')),
        borderWidth: 1,
        borderDash: s.isForecast.some(Boolean) ? [4, 3] : [],
        borderRadius: 2,
        stack: 'stack',
      };
    });

    return { data: { labels, datasets } as ChartData<'bar'>, series };
  }, [monthly]);
}

function usePlatformShare(mode: 'volume' | 'growth', monthly: MonthlyRow[] | null | undefined) {
  return useMemo(() => {
    if (mode === 'volume') {
      let labels: string[], datasets: ChartData<'line'>['datasets'];

      if (monthly && monthly.length) {
        const allMonths = Array.from(new Set(monthly.map(r => r.month))).sort();
        const platforms = Array.from(new Set(monthly.map(r => r.platform)));
        labels = allMonths.map(m => {
          const r = monthly.find(x => x.month === m);
          return r ? (r.is_forecast ? r.label + 'F' : r.label) : m;
        });
        datasets = platforms.map(p => {
          const color = PLATFORM_COLORS[p] ?? '#888';
          const isForecast = allMonths.map(m => monthly.find(r => r.platform === p && r.month === m)?.is_forecast ?? false);
          const data = allMonths.map(m => {
            const pVol = monthly.find(r => r.platform === p && r.month === m)?.volume_000s ?? 0;
            const total = platforms.reduce((s, pl) =>
              s + (monthly.find(r => r.platform === pl && r.month === m)?.volume_000s ?? 0), 0);
            return total > 0 ? Math.round((pVol / total) * 1000) / 10 : 0;
          });
          return {
            label: p, data, borderColor: color, backgroundColor: color + '18',
            borderWidth: 2,
            pointRadius: isForecast.map(f => (f ? 4 : 2)),
            pointStyle: isForecast.map(f => (f ? 'triangle' : 'circle')),
            pointHoverRadius: 5, tension: 0.4, fill: false,
            segment: { borderDash: (ctx: { p1DataIndex: number }) => (isForecast[ctx.p1DataIndex] ? [5, 4] : []) },
          };
        });
      } else {
        labels = FALLBACK_SHARE.years;
        const isForecast = FALLBACK_SHARE.years.map(y => y.endsWith('F'));
        datasets = FALLBACK_SHARE.platforms.map(s => ({
          label: s.label, data: s.data, borderColor: s.color, backgroundColor: s.color + '18',
          borderWidth: 2,
          pointRadius: isForecast.map(f => (f ? 4 : 2)),
          pointStyle:  isForecast.map(f => (f ? 'triangle' : 'circle')),
          pointHoverRadius: 5, tension: 0.4, fill: false,
          segment: { borderDash: (ctx: { p1DataIndex: number }) => (isForecast[ctx.p1DataIndex] ? [5, 4] : []) },
        }));
      }

      return { type: 'line' as const, data: { labels, datasets } as ChartData<'line'> };
    }

    // growth mode → bar chart of delta between last two actual periods
    let labels: string[], data: number[];
    if (monthly && monthly.length) {
      const allMonths = Array.from(new Set(monthly.map(r => r.month))).sort();
      const platforms = Array.from(new Set(monthly.map(r => r.platform)));
      const actualMths = allMonths.filter(m => {
        const r = monthly.find(x => x.month === m);
        return r && !r.is_forecast;
      });
      const m1 = actualMths.at(-1)!;
      const m0 = actualMths.at(-2)!;
      const shareFor = (p: string, m: string) => {
        const pVol = monthly.find(r => r.platform === p && r.month === m)?.volume_000s ?? 0;
        const total = platforms.reduce((s, pl) =>
          s + (monthly.find(r => r.platform === pl && r.month === m)?.volume_000s ?? 0), 0);
        return total > 0 ? (pVol / total) * 100 : 0;
      };
      const entries = platforms
        .map(p => ({ label: p, delta: shareFor(p, m1) - shareFor(p, m0) }))
        .sort((a, b) => b.delta - a.delta);
      labels = entries.map(e => e.label);
      data   = entries.map(e => +e.delta.toFixed(2));
    } else {
      const last = FALLBACK_SHARE.platforms
        .map(s => ({ label: s.label, delta: +(s.data.at(-1)! - s.data.at(-2)!).toFixed(2) }))
        .sort((a, b) => b.delta - a.delta);
      labels = last.map(e => e.label);
      data   = last.map(e => e.delta);
    }
    const bgColors = data.map(d => (d >= 0 ? '#10B98188' : '#EF444488'));

    return {
      type: 'bar' as const,
      data: {
        labels,
        datasets: [{ data, backgroundColor: bgColors, borderRadius: 4, borderWidth: 0 }],
      } as ChartData<'bar'>,
    };
  }, [mode, monthly]);
}

// ── Shared chart options ─────────────────────────────────────────
const volOptions: ChartOptions<'bar'> = {
  responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
  scales: {
    x: { stacked: true, grid: { display: false },
      ticks: { color: cfg.tickColor, font: { size: 10 }, maxTicksLimit: 12, maxRotation: 45, autoSkip: true },
      border: { color: 'transparent' } },
    y: { stacked: true, grid: { color: cfg.gridColor },
      ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => fmtVolume(Number(v)) + 'k' },
      border: { color: 'transparent' } },
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: cfg.tooltipBg, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1,
      callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}k` },
    },
  },
};

const shareLineOptions: ChartOptions<'line'> = {
  responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
  interaction: { mode: 'index', intersect: false },
  scales: {
    x: { grid: { display: false }, ticks: { color: cfg.tickColor, font: { size: 10 }, maxTicksLimit: 12, maxRotation: 45, autoSkip: true }, border: { color: 'transparent' } },
    y: { min: 0, max: 100, grid: { color: cfg.gridColor },
      ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => v + '%' }, border: { color: 'transparent' } },
  },
  plugins: {
    legend: { position: 'bottom', labels: { color: '#4D6680', font: { size: 9 }, boxWidth: 8, padding: 5 } },
    tooltip: { backgroundColor: cfg.tooltipBg, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1,
      callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}% of searches` } },
  },
};

const shareGrowthOptions: ChartOptions<'bar'> = {
  responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
  scales: {
    x: { grid: { display: false }, ticks: { color: cfg.tickColor, font: { size: 11 } }, border: { color: 'transparent' } },
    y: { grid: { color: cfg.gridColor },
      ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => (Number(v) > 0 ? '+' : '') + v + 'pp' },
      border: { color: 'transparent' } },
  },
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: cfg.tooltipBg, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1,
      callbacks: { label: (ctx) => ` Share change: ${Number(ctx.raw) > 0 ? '+' : ''}${ctx.raw} pp MoM` } },
  },
};

const stackedPctOptions: ChartOptions<'bar'> = {
  responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
  scales: {
    x: { stacked: true, grid: { display: false }, ticks: { color: cfg.tickColor, font: { size: 10 } }, border: { color: 'transparent' } },
    y: { stacked: true, max: 100, grid: { color: cfg.gridColor },
      ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => v + '%' }, border: { color: 'transparent' } },
  },
  plugins: {
    legend: { position: 'bottom', labels: { color: '#4D6680', font: { size: 9 }, boxWidth: 8, padding: 5 } },
    tooltip: { backgroundColor: cfg.tooltipBg, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1,
      callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}%` } },
  },
};

const groupedPctOptions: ChartOptions<'bar'> = {
  responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
  scales: {
    x: { grid: { display: false }, ticks: { color: cfg.tickColor, font: { size: 10 } }, border: { color: 'transparent' } },
    y: { max: 100, grid: { color: cfg.gridColor },
      ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => v + '%' }, border: { color: 'transparent' } },
  },
  plugins: {
    legend: { position: 'bottom', labels: { color: '#4D6680', font: { size: 9 }, boxWidth: 8, padding: 5 } },
    tooltip: { backgroundColor: cfg.tooltipBg, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1 },
  },
};

const donutOptions: ChartOptions<'doughnut'> = {
  responsive: true, maintainAspectRatio: true, cutout: '62%',
  animation: { duration: 800 },
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: '#4D6680', font: { size: 10 }, boxWidth: 10, padding: 6,
        generateLabels: (chart) => (chart.data.labels as string[]).map((label, i) => ({
          text: `${label} ${(chart.data.datasets[0].data as number[])[i]}%`,
          fillStyle: (chart.data.datasets[0].backgroundColor as string[])[i],
          strokeStyle: '#fff', lineWidth: 1, index: i,
        })),
      },
    },
    tooltip: { backgroundColor: cfg.tooltipBg, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1,
      callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.raw}%` } },
  },
};

// ── Static filter options ────────────────────────────────────────
const BRAND_OPTS = [
  { value: 'all',     label: 'All Brands' },
  { value: 'nescafe', label: 'Nescafé' },
  { value: 'kitkat',  label: 'KitKat' },
  { value: 'felix',   label: 'Felix' },
  { value: 'maggi',   label: 'Maggi' },
];
const MARKET_OPTS = [
  { value: 'all', label: 'All Markets' },
  { value: 'UK',  label: 'United Kingdom' },
  { value: 'DE',  label: 'Germany' },
  { value: 'FR',  label: 'France' },
  { value: 'US',  label: 'United States' },
];

// ── Main view ────────────────────────────────────────────────────
export default function IntentOverviewView() {
  const [filters, setFilters] = useState<Filters>({ brand: 'all', country: 'all', category: 'all' });
  const [platformShareMode, setPlatformShareMode] = useState<'volume' | 'growth'>('volume');
  const qs = buildQS(filters);

  const monthlyQ    = useOptionalEndpoint<MonthlyRow>('/api/search-volume-monthly', 'io-monthly', qs);
  const brandShareQ = useOptionalEndpoint<BrandShareRow>('/api/brand-share',        'io-brand',   qs);
  const marketQ     = useOptionalEndpoint<MarketShareRow>('/api/market-share',      'io-market',  qs);

  const { signals: accessibleSignals } = useAccessibleSignals();
  const categoryOpts = useMemo(() => {
    const cats = Array.from(new Set(accessibleSignals
      .map(s => s.category)
      .filter((c): c is string => !!c))).sort();
    return [{ value: 'all', label: 'All Categories' }, ...cats.map(c => ({ value: c, label: c }))];
  }, [accessibleSignals]);

  const vol   = useVolumeByChannel(monthlyQ.data);
  const share = usePlatformShare(platformShareMode, monthlyQ.data);

  const brandComp = useMemo(() => {
    const PLATFORMS = ['Google', 'TikTok', 'Amazon', 'Pinterest', 'Instagram', 'YouTube', 'ChatGPT'];
    let labels = PLATFORMS;
    let nestleData = [27, 24, 33, 25, 32, 21, 28];
    if (brandShareQ.data) {
      labels = PLATFORMS.filter(p => brandShareQ.data!.some(r => r.platform === p));
      nestleData = labels.map(p => {
        const r = brandShareQ.data!.find(x => x.platform === p);
        return r ? Math.round(r.nestle_share_pct) : 0;
      });
    }
    const compData = nestleData.map(v => 100 - v);
    return {
      labels,
      datasets: [
        { label: 'Nestlé',      data: nestleData, backgroundColor: '#001B3D', borderRadius: 2, stack: 'stack' },
        { label: 'Competitors', data: compData,   backgroundColor: '#C8D8E8', borderRadius: 2, stack: 'stack' },
      ],
    } as ChartData<'bar'>;
  }, [brandShareQ.data]);

  const donut = useMemo(() => {
    const TOP_N = 4;
    const nestleColor = '#001B3D';
    const compColors  = ['#1B5FBE', '#4B9FFF', '#90C4E8', '#C8DCF0'];
    const otherColor  = '#D0DDE8';

    let labels: string[], data: number[], bg: string[];
    if (marketQ.data) {
      const sorted = [...marketQ.data].sort((a, b) => b.share_pct - a.share_pct);
      const top    = sorted.slice(0, TOP_N);
      const rest   = sorted.slice(TOP_N);
      const otherPct = rest.reduce((s, r) => s + r.share_pct, 0);
      labels = [...top.map(r => r.brand), ...(rest.length ? ['Other'] : [])];
      data   = [
        ...top.map(r => Math.round(r.share_pct * 10) / 10),
        ...(rest.length ? [Math.round(otherPct * 10) / 10] : []),
      ];
      bg = labels.map((l, i) => {
        if (l === 'Other') return otherColor;
        const row = top.find(r => r.brand === l);
        if (row?.is_nestle) return nestleColor;
        const compIdx = labels.slice(0, i).filter(x =>
          x !== 'Other' && !top.find(r => r.brand === x && r.is_nestle)).length;
        return compColors[compIdx] ?? compColors[compColors.length - 1];
      });
    } else {
      labels = ['Nestlé', 'Unilever', 'Mars', 'Danone', 'Other'];
      data   = [26.7, 23.4, 18.2, 15.8, 15.9];
      bg     = [nestleColor, compColors[0], compColors[1], compColors[2], otherColor];
    }
    return {
      labels,
      datasets: [{ data, backgroundColor: bg, borderWidth: 2, borderColor: '#FFFFFF', hoverBorderWidth: 3 }],
    } as ChartData<'doughnut'>;
  }, [marketQ.data]);

  const social = useMemo(() => {
    const SOCIAL = ['TikTok', 'Pinterest', 'Instagram', 'YouTube'];
    let nestleData = [24, 25, 28, 32];
    if (brandShareQ.data) {
      const rows = brandShareQ.data.filter(r => SOCIAL.includes(r.platform));
      if (rows.length) {
        nestleData = SOCIAL.map(p => {
          const r = rows.find(x => x.platform === p);
          return r ? Math.round(r.nestle_share_pct) : 0;
        });
      }
    }
    const compData = nestleData.map(v => 100 - v);
    return {
      labels: SOCIAL,
      datasets: [
        { label: 'Nestlé',      data: nestleData, backgroundColor: '#001B3D', borderRadius: 3 },
        { label: 'Competitors', data: compData,   backgroundColor: '#4B9FFF', borderRadius: 3 },
      ],
    } as ChartData<'bar'>;
  }, [brandShareQ.data]);

  // Close pill dropdowns on outside click
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!barRef.current) return;
      if (!barRef.current.contains(e.target as Node)) {
        barRef.current.querySelectorAll<HTMLElement>('.co-filter-pill').forEach(el => el.blur());
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const labelFor = (opts: { value: string; label: string }[], v: string) =>
    opts.find(o => o.value === v)?.label ?? v;

  return (
    <div id="view-intent-overview">
      {/* Filter bar */}
      <div className="co-filter-bar" id="intent-filter-bar" ref={barRef}>
        <FilterPill
          label="Brand"
          valueLabel={labelFor(BRAND_OPTS, filters.brand)}
          options={BRAND_OPTS}
          active={filters.brand}
          onSelect={(v) => setFilters(f => ({ ...f, brand: v }))}
        />
        <FilterPill
          label="Market"
          valueLabel={labelFor(MARKET_OPTS, filters.country)}
          options={MARKET_OPTS}
          active={filters.country}
          onSelect={(v) => setFilters(f => ({ ...f, country: v }))}
        />
        <FilterPill
          label="Category"
          valueLabel={labelFor(categoryOpts, filters.category)}
          options={categoryOpts}
          active={filters.category}
          onSelect={(v) => setFilters(f => ({ ...f, category: v }))}
        />
      </div>

      {/* Row 1 */}
      <div className="co-charts-row">
        <div className="chart-panel co-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Volume of searches per Media Channel</div>
              <div className="panel-desc">Search volume index (000s) by platform over time</div>
            </div>
          </div>
          <div className="co-chart-legend">
            {vol.series.map(s => (
              <span className="co-legend-item" key={s.platform}>
                <span className="co-legend-dot" style={{ background: PLATFORM_COLORS[s.platform] ?? '#888' }} />
                {s.platform}
              </span>
            ))}
            <span className="co-legend-item" style={{ marginLeft: 8 }}>
              <span className="co-legend-dot" style={{ background: 'rgba(100,100,100,0.35)', border: '1px dashed #999' }} />
              Forecast
            </span>
          </div>
          <div className="co-chart-wrap">
            <Bar data={vol.data} options={volOptions} />
          </div>
        </div>

        <div className="chart-panel co-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Platform Share of Search</div>
              <div className="panel-desc">
                Volume: % share of total cross-channel volume &nbsp;&middot;&nbsp; Growth: YoY % change by platform
              </div>
            </div>
            <div className="hm-toggle">
              <button
                type="button"
                className={`hm-toggle-btn ${platformShareMode === 'volume' ? 'active' : ''}`}
                onClick={() => setPlatformShareMode('volume')}
              >Volume</button>
              <button
                type="button"
                className={`hm-toggle-btn ${platformShareMode === 'growth' ? 'active' : ''}`}
                onClick={() => setPlatformShareMode('growth')}
              >Growth</button>
            </div>
          </div>
          <div className="co-chart-wrap">
            {share.type === 'line'
              ? <Line data={share.data} options={shareLineOptions} />
              : <Bar  data={share.data} options={shareGrowthOptions} />}
          </div>
        </div>
      </div>

      {/* Row 2 */}
      <div className="co-charts-row thirds">
        <div className="chart-panel co-panel">
          <div className="panel-hdr">
            <div className="panel-title">Brand vs Competitors Per Channel</div>
            <div className="panel-desc">Share of searches — Nestlé vs market</div>
          </div>
          <div className="co-chart-wrap">
            <Bar data={brandComp} options={stackedPctOptions} />
          </div>
        </div>

        <div className="chart-panel co-panel">
          <div className="panel-hdr">
            <div className="panel-title">Share of Searches</div>
            <div className="panel-desc">Brand market share breakdown</div>
          </div>
          <div className="co-chart-wrap donut-wrap">
            <Doughnut data={donut} options={donutOptions} />
          </div>
        </div>

        <div className="chart-panel co-panel">
          <div className="panel-hdr">
            <div className="panel-title">Brand vs Competitors Social Media</div>
            <div className="panel-desc">Share on social-first platforms</div>
          </div>
          <div className="co-chart-wrap">
            <Bar data={social} options={groupedPctOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
