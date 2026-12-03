import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { INTENT_CONFIG, type IntentStage } from '../../config/intentConfig';
import type { SignalRow } from '../../hooks/useSignals';
import type { Mode } from '../panels/ModeToggle';

const cfg = INTENT_CONFIG.chartDefaults;
const STAGES: IntentStage[] = ['awareness', 'consideration', 'purchase'];

export default function BrandIntentMixChart({
  signals, mode,
}: { signals: SignalRow[]; mode: Mode }) {
  const { data, options, minHeight } = useMemo(() => {
    const brands = Array.from(new Set(signals.map(s => s.brand).filter((b): b is string => !!b))).sort();

    const datasets = STAGES.map(st => ({
      label: INTENT_CONFIG.intentStages[st].label,
      data: brands.map(brand => {
        const bs = signals.filter(s => s.brand === brand);
        if (mode === 'volume') {
          const total = bs.reduce((a, s) => a + (Number(s.volume) || 0), 0) || 1;
          const sv    = bs.filter(s => s.intentStage === st)
                          .reduce((a, s) => a + (Number(s.volume) || 0), 0);
          return Math.round((sv / total) * 100);
        }
        const ss = bs.filter(s => s.intentStage === st);
        if (!ss.length) return 0;
        return +(ss.reduce((a, s) => a + (Number(s.delta) || 0), 0) / ss.length).toFixed(1);
      }),
      backgroundColor: INTENT_CONFIG.intentStages[st].color + 'AA',
      borderColor:     INTENT_CONFIG.intentStages[st].color,
      borderWidth: 1,
    }));

    const isVol = mode === 'volume';
    const chartData: ChartData<'bar'> = { labels: brands, datasets };
    const chartOptions: ChartOptions<'bar'> = {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 0 },
      animation: { duration: 600 },
      scales: {
        x: {
          stacked: isVol,
          max: isVol ? 100 : undefined,
          grid: { color: cfg.gridColor },
          ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => v + '%' },
          border: { color: 'transparent' },
        },
        y: {
          stacked: isVol,
          grid: { display: false },
          ticks: { color: '#0D1F35', font: { size: 11 } },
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
          mode: 'index',
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}${isVol ? '%' : ' % growth'}`,
          },
        },
      },
    };
    return {
      data: chartData,
      options: chartOptions,
      minHeight: Math.max(200, brands.length * 38 + 40),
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
