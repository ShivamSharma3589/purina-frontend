import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { INTENT_CONFIG } from '../../config/intentConfig';
import { platformColor } from '../../lib/format';
import { useFilteredSignals } from '../../hooks/useSignals';

const tooltipBase = { backgroundColor: '#001B3D', titleColor: '#fff', bodyColor: '#CBD5E1', padding: 10 };

export default function PlatformSplitByMarketChart({ mode }: { mode: 'volume' | 'growth' }) {
  const { signals } = useFilteredSignals();

  const { chartData, hasData } = useMemo(() => {
    const markets = Array.from(new Set(signals.map(s => s.country).filter((c): c is string => !!c))).sort();
    if (!markets.length) return { chartData: null as ChartData<'bar'> | null, hasData: false };

    const platforms = Object.keys(INTENT_CONFIG.platforms)
      .filter(p => signals.some(s => s.platform === p));

    const datasets = platforms.map(plt => ({
      label: plt,
      data: markets.map(mkt => {
        const cs = signals.filter(s => s.country === mkt);
        if (mode === 'volume') {
          const total = cs.length || 1;
          return Math.round((cs.filter(s => s.platform === plt).length / total) * 100);
        }
        const ss = cs.filter(s => s.platform === plt);
        if (!ss.length) return 0;
        return +(ss.reduce((a, s) => a + (Number(s.delta) || 0), 0) / ss.length).toFixed(1);
      }),
      backgroundColor: platformColor(plt) + 'AA',
      borderColor:     platformColor(plt),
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
