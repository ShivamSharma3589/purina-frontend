import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { INTENT_CONFIG } from '../../config/intentConfig';
import { fmtVolume } from '../../lib/format';
import type { SignalRow } from '../../hooks/useSignals';

const cfg = INTENT_CONFIG.chartDefaults;
const TOP_BRAND_COUNT = 8;

function brandColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360}, 62%, 48%)`;
}

/**
 * Top-N brand volume trend derived from each signal's `trend` array
 * aggregated by brand. Complements the reference `#brand-trend-chart`
 * which had no server data source of its own.
 */
export default function BrandVolumeTrendChart({ signals }: { signals: SignalRow[] }) {
  const data = useMemo<ChartData<'line'>>(() => {
    const maxLen = signals.reduce((m, s) => Math.max(m, s.trend?.length ?? 0), 0);
    if (!maxLen) return { labels: [], datasets: [] };

    const byBrand = new Map<string, number[]>();
    for (const s of signals) {
      if (!s.brand || !s.trend?.length) continue;
      const arr = byBrand.get(s.brand) ?? new Array(maxLen).fill(0);
      for (let i = 0; i < s.trend.length; i++) {
        const idx = maxLen - s.trend.length + i;
        arr[idx] = (arr[idx] ?? 0) + (s.trend[i] ?? 0);
      }
      byBrand.set(s.brand, arr);
    }

    const top = [...byBrand.entries()]
      .map(([k, v]) => [k, v.reduce((a, b) => a + b, 0), v] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_BRAND_COUNT);

    const labels = Array.from({ length: maxLen }, (_, i) => `M${i + 1}`);
    const datasets = top.map(([brand, , series]) => {
      const color = brandColor(brand);
      return {
        label: brand,
        data: series,
        borderColor: color,
        backgroundColor: color + '22',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.4,
        fill: false,
      };
    });
    return { labels, datasets };
  }, [signals]);

  const options = useMemo<ChartOptions<'line'>>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 500 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#4D6680', font: { size: 10 }, boxWidth: 8, padding: 6 },
      },
      tooltip: {
        backgroundColor: cfg.tooltipBg,
        borderColor: 'rgba(255,255,255,0.15)',
        borderWidth: 1,
        callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${fmtVolume(Number(ctx.raw))}` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: cfg.tickColor, font: { size: 10 } } },
      y: {
        grid: { color: cfg.gridColor },
        ticks: {
          color: cfg.tickColor,
          font: { size: 10 },
          callback: (v) => fmtVolume(Number(v)),
        },
      },
    },
  }), []);

  if (!data.datasets.length) {
    return <div style={{ color: '#95A8BC', fontSize: 12 }}>No trend data.</div>;
  }
  return <Line data={data} options={options} />;
}
