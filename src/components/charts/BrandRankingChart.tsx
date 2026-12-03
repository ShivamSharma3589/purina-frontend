import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { INTENT_CONFIG } from '../../config/intentConfig';
import { fmtVolume } from '../../lib/format';
import type { SignalRow } from '../../hooks/useSignals';
import type { Mode } from '../panels/ModeToggle';

const cfg = INTENT_CONFIG.chartDefaults;

const BRAND_COLORS: Record<string, string> = {
  'Nescafé': '#4285F4', 'Nespresso': '#1B5FBE',
  'KitKat': '#E60023',  'Milkybar': '#FF6B9D',
  'Felix': '#FF9900',   'Purina': '#FFB347',
  'NAN': '#8B5CF6',
  'San Pellegrino': '#10B981', 'Perrier': '#34D399', 'Nesquik': '#6EE7B7',
  'Maggi': '#F59E0B',
  'Nestlé Health Science': '#0A4DB5',
  'Lion': '#D97706',
  'Nestlé': '#001B3D',
};

export default function BrandRankingChart({
  signals, mode,
}: { signals: SignalRow[]; mode: Mode }) {
  const { data, options, minHeight } = useMemo(() => {
    let labels: string[];
    let values: number[];
    let bgColors: string[];
    let borderColors: string[];
    let tooltipCb: (ctx: { raw: unknown }) => string;

    if (mode === 'volume') {
      const brandVols = new Map<string, number>();
      for (const s of signals) {
        if (!s.brand) continue;
        brandVols.set(s.brand, (brandVols.get(s.brand) ?? 0) + (Number(s.volume) || 0));
      }
      const sorted = [...brandVols.entries()].sort((a, b) => b[1] - a[1]);
      labels       = sorted.map(([b]) => b);
      values       = sorted.map(([, v]) => v);
      bgColors     = labels.map(l => (BRAND_COLORS[l] ?? '#4B9FFF') + 'CC');
      borderColors = labels.map(l =>  BRAND_COLORS[l] ?? '#4B9FFF');
      tooltipCb    = (ctx) => ` Volume: ${fmtVolume(Number(ctx.raw))}`;
    } else {
      const sums   = new Map<string, number>();
      const counts = new Map<string, number>();
      for (const s of signals) {
        if (!s.brand) continue;
        sums.set(s.brand, (sums.get(s.brand) ?? 0) + (Number(s.delta) || 0));
        counts.set(s.brand, (counts.get(s.brand) ?? 0) + 1);
      }
      const sorted = [...sums.entries()]
        .map(([b, sum]) => [b, sum / (counts.get(b) ?? 1)] as const)
        .sort((a, b) => b[1] - a[1]);
      labels       = sorted.map(([b]) => b);
      values       = sorted.map(([, d]) => +d.toFixed(1));
      bgColors     = values.map(d => (d >= 0 ? '#05966988' : '#DC262688'));
      borderColors = values.map(d => (d >= 0 ? '#059669'   : '#DC2626'));
      tooltipCb    = (ctx) => ` Growth: ${Number(ctx.raw) > 0 ? '+' : ''}${ctx.raw}%`;
    }

    const chartData: ChartData<'bar'> = {
      labels,
      datasets: [{
        data: values,
        backgroundColor: bgColors,
        borderColor: borderColors,
        borderWidth: 1,
        borderRadius: 4,
      }],
    };

    const chartOptions: ChartOptions<'bar'> = {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 0 },
      animation: { duration: 600 },
      scales: {
        x: {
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
        y: {
          grid: { display: false },
          ticks: { color: '#0D1F35', font: { size: 11
            //  weight: '500'
             } },
          border: { color: 'transparent' },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: cfg.tooltipBg,
          borderColor: 'rgba(255,255,255,0.15)',
          borderWidth: 1,
          callbacks: { label: tooltipCb },
        },
      },
    };

    return {
      data: chartData,
      options: chartOptions,
      minHeight: Math.max(200, labels.length * 38 + 40),
    };
  }, [signals, mode]);

  if (!data.labels?.length) {
    return <div style={{ color: '#95A8BC', fontSize: 12 }}>No brand data.</div>;
  }
  return (
    <div style={{ position: 'absolute', inset: 0, height: minHeight }}>
      <Bar data={data} options={options} />
    </div>
  );
}
