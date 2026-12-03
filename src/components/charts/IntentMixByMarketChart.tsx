import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { INTENT_CONFIG, type IntentStage } from '../../config/intentConfig';
import { useFilteredSignals } from '../../hooks/useSignals';

const tooltipBase = { backgroundColor: '#001B3D', titleColor: '#fff', bodyColor: '#CBD5E1', padding: 10 };
const STAGES: IntentStage[] = ['awareness', 'consideration', 'purchase'];

export default function IntentMixByMarketChart({ mode }: { mode: 'volume' | 'growth' }) {
  const { signals } = useFilteredSignals();

  const { chartData, hasData } = useMemo(() => {
    const markets = Array.from(new Set(signals.map(s => s.country).filter((c): c is string => !!c))).sort();
    if (!markets.length) return { chartData: null as ChartData<'bar'> | null, hasData: false };

    const datasets = STAGES.map(st => ({
      label: INTENT_CONFIG.intentStages[st].label,
      data: markets.map(mkt => {
        const cs = signals.filter(s => s.country === mkt);
        if (mode === 'volume') {
          const total = cs.reduce((a, s) => a + (Number(s.volume) || 0), 0) || 1;
          const sv    = cs.filter(s => s.intentStage === st)
                          .reduce((a, s) => a + (Number(s.volume) || 0), 0);
          return Math.round((sv / total) * 100);
        }
        const ss = cs.filter(s => s.intentStage === st);
        if (!ss.length) return 0;
        return +(ss.reduce((a, s) => a + (Number(s.delta) || 0), 0) / ss.length).toFixed(1);
      }),
      backgroundColor: INTENT_CONFIG.intentStages[st].color + 'AA',
      borderColor:     INTENT_CONFIG.intentStages[st].color,
      borderWidth: 1,
    }));

    return {
      chartData: { labels: markets, datasets } as ChartData<'bar'>,
      hasData: true,
    };
  }, [signals, mode]);

  const options = useMemo<ChartOptions<'bar'>>(() => {
    const isVol = mode === 'volume';
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400 },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#4D6680', font: { size: 11 }, boxWidth: 10, padding: 10 },
        },
        tooltip: {
          ...tooltipBase,
          mode: 'index',
          callbacks: { label: (item) => `  ${item.dataset.label}: ${item.parsed.x}%` },
        },
      },
      scales: {
        x: {
          stacked: isVol,
          max: isVol ? 100 : undefined,
          grid: { color: 'rgba(0,0,0,0.06)' },
          ticks: { color: '#95A8BC', font: { size: 10 }, callback: (v) => v + '%' },
        },
        y: {
          stacked: isVol,
          grid: { display: false },
          ticks: { color: '#0D1F35', font: { size: 12 } },
        },
      },
    };
  }, [mode]);

  if (!hasData || !chartData) {
    return <div style={{ color: '#95A8BC', fontSize: 12 }}>No market data.</div>;
  }
  return <Bar data={chartData} options={options} />;
}
