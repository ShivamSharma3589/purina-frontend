import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { useFilteredSignals, type SignalRow } from '../../hooks/useSignals';
import { INTENT_CONFIG } from '../../config/intentConfig';

function platformColor(p: string): string {
  return (INTENT_CONFIG.platforms as Record<string, { color: string }>)[p]?.color ?? '#888';
}

/** Sum each platform's per-signal trend arrays into a single line series. */
function buildTrendDataset(signals: SignalRow[]): ChartData<'line'> {
  const maxLen = signals.reduce((m, s) => Math.max(m, s.trend?.length ?? 0), 0);
  const byPlatform = new Map<string, number[]>();

  for (const s of signals) {
    if (!s.platform || !s.trend?.length) continue;
    const series = byPlatform.get(s.platform) ?? new Array(maxLen).fill(0);
    for (let i = 0; i < s.trend.length; i++) {
      const idx = maxLen - s.trend.length + i;
      series[idx] = (series[idx] ?? 0) + (s.trend[i] ?? 0);
    }
    byPlatform.set(s.platform, series);
  }

  const labels = Array.from({ length: maxLen }, (_, i) => `W${i + 1}`);
  const datasets = Array.from(byPlatform.entries())
    .sort((a, b) => b[1].reduce((x, y) => x + y, 0) - a[1].reduce((x, y) => x + y, 0))
    .map(([platform, data]) => ({
      label: platform,
      data,
      borderColor: platformColor(platform),
      backgroundColor: platformColor(platform) + '22',
      tension: 0.35,
      borderWidth: 2,
      pointRadius: 0,
      fill: false,
    }));

  return { labels, datasets };
}

const trendOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
    tooltip: { backgroundColor: INTENT_CONFIG.chartDefaults.tooltipBg },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: INTENT_CONFIG.chartDefaults.tickColor } },
    y: {
      grid: { color: INTENT_CONFIG.chartDefaults.gridColor },
      ticks: {
        color: INTENT_CONFIG.chartDefaults.tickColor,
        callback: (v) => Intl.NumberFormat('en', { notation: 'compact' }).format(Number(v)),
      },
    },
  },
};

export default function TrendChart() {
  const { signals, isLoading, error } = useFilteredSignals();
  const chartData = useMemo(() => buildTrendDataset(signals), [signals]);

  if (isLoading) return <div className="chart-wrap">Loading…</div>;
  if (error) return <div className="chart-wrap">Failed to load trend data.</div>;
  if (!chartData.datasets.length) return <div className="chart-wrap">No data.</div>;

  return (
    <div style={{ position: 'relative', height: 320 }}>
      <Line data={chartData} options={trendOptions} />
    </div>
  );
}
