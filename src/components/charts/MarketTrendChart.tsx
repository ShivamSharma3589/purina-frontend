import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { fmtVolume } from '../../lib/format';
import { useFilteredSignals } from '../../hooks/useSignals';

const tooltipBase = { backgroundColor: '#001B3D', titleColor: '#fff', bodyColor: '#CBD5E1', padding: 10 };

// Distinct per-market palette (deterministic hash → hue)
function marketColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return `hsl(${hue}, 62%, 48%)`;
}

/**
 * "Market Volume Trend" — synthetic monthly series per market derived from
 * each signal's `trend` array (aggregated by country). Matches the visual
 * intent of the reference chart even without a `/api/market-volume-trend`
 * endpoint.
 */
export default function MarketTrendChart() {
  const { signals } = useFilteredSignals();

  const chartData = useMemo<ChartData<'line'>>(() => {
    const maxLen = signals.reduce((m, s) => Math.max(m, s.trend?.length ?? 0), 0);
    if (!signals.length || !maxLen) return { labels: [], datasets: [] };

    const byMarket = new Map<string, number[]>();
    for (const s of signals) {
      const mkt = s.country;
      if (!mkt || !s.trend?.length) continue;
      const arr = byMarket.get(mkt) ?? new Array(maxLen).fill(0);
      for (let i = 0; i < s.trend.length; i++) {
        const idx = maxLen - s.trend.length + i;
        arr[idx] = (arr[idx] ?? 0) + (s.trend[i] ?? 0);
      }
      byMarket.set(mkt, arr);
    }

    // Keep top 8 markets by total volume for readability
    const topMarkets = [...byMarket.entries()]
      .map(([k, v]) => [k, v.reduce((a, b) => a + b, 0), v] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const labels = Array.from({ length: maxLen }, (_, i) => `M${i + 1}`);
    const datasets = topMarkets.map(([mkt, , series]) => {
      const color = marketColor(mkt);
      return {
        label: mkt,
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
    animation: { duration: 400 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#4D6680', font: { size: 10 }, boxWidth: 8, padding: 6 },
      },
      tooltip: {
        ...tooltipBase,
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${fmtVolume(Number(ctx.raw))}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#95A8BC', font: { size: 10 } } },
      y: {
        grid: { color: 'rgba(0,0,0,0.06)' },
        ticks: {
          color: '#95A8BC',
          font: { size: 10 },
          callback: (v) => fmtVolume(Number(v)),
        },
      },
    },
  }), []);

  if (!chartData.datasets.length) {
    return <div style={{ color: '#95A8BC', fontSize: 12 }}>No trend data.</div>;
  }
  return <Line data={chartData} options={options} />;
}
