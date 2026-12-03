import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { INTENT_CONFIG } from '../../config/intentConfig';
import { fmtVolume } from '../../lib/format';
import type { SignalRow } from '../../hooks/useSignals';
import type { Mode } from '../panels/ModeToggle';

const cfg = INTENT_CONFIG.chartDefaults;
const MKT_COLORS = ['#001B3D', '#1B5FBE', '#4B9FFF', '#90C4E8', '#10B981', '#F59E0B'];
const TOP_BRAND_COUNT = 6;

export default function MarketBreakdownChart({
  signals, mode,
}: { signals: SignalRow[]; mode: Mode }) {
  const { data, options } = useMemo(() => {
    const markets = Array.from(new Set(signals.map(s => s.country).filter((c): c is string => !!c))).sort();
    const brandVols = new Map<string, number>();
    for (const s of signals) {
      if (!s.brand) continue;
      brandVols.set(s.brand, (brandVols.get(s.brand) ?? 0) + (Number(s.volume) || 0));
    }
    const topBrands = [...brandVols.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_BRAND_COUNT)
      .map(([b]) => b);

    const datasets = topBrands.map((brand, i) => ({
      label: brand,
      data: markets.map(m => {
        const sigs = signals.filter(s => s.brand === brand && s.country === m);
        if (mode === 'volume') return sigs.reduce((a, s) => a + (Number(s.volume) || 0), 0);
        if (!sigs.length) return 0;
        return +(sigs.reduce((a, s) => a + (Number(s.delta) || 0), 0) / sigs.length).toFixed(1);
      }),
      backgroundColor: MKT_COLORS[i % MKT_COLORS.length] + 'CC',
      borderColor:     MKT_COLORS[i % MKT_COLORS.length],
      borderWidth: 1,
      borderRadius: 3,
    }));

    const chartData: ChartData<'bar'> = { labels: markets, datasets };
    const chartOptions: ChartOptions<'bar'> = {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 0 },
      animation: { duration: 600 },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: cfg.tickColor, font: { size: 11 } },
          border: { color: 'transparent' },
        },
        y: {
          grid: { color: cfg.gridColor },
          ticks: {
            color: cfg.tickColor,
            font: { size: 10 },
            callback: mode === 'volume'
              ? (v) => fmtVolume(Number(v))
              : (v) => v + '%',
          },
          border: { color: 'transparent' },
        },
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#4D6680', font: { size: 9 }, boxWidth: 8, padding: 6 },
        },
        tooltip: {
          backgroundColor: cfg.tooltipBg,
          borderColor: 'rgba(255,255,255,0.15)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${mode === 'volume' ? fmtVolume(Number(ctx.raw)) : ctx.raw + '%'}`,
          },
        },
      },
    };
    return { data: chartData, options: chartOptions };
  }, [signals, mode]);

  if (!data.labels?.length) {
    return <div style={{ color: '#95A8BC', fontSize: 12 }}>No market data.</div>;
  }
  return <Bar data={data} options={options} />;
}
