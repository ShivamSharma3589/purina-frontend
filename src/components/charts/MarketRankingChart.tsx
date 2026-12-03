import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { fmtVolume } from '../../lib/format';
import type { CountryDataMap } from './globalData';

const tooltipBase = { backgroundColor: '#001B3D', titleColor: '#fff', bodyColor: '#CBD5E1', padding: 10 };

export default function MarketRankingChart({
  countryData,
  mode,
}: {
  countryData: CountryDataMap;
  mode: 'volume' | 'growth';
}) {
  const { data, options } = useMemo(() => {
    const all = Object.values(countryData);
    const sorted = mode === 'volume'
      ? [...all].sort((a, b) => b.volume - a.volume).slice(0, 15)
      : [...all].sort((a, b) => b.delta - a.delta);

    const values = sorted.map(d => (mode === 'volume' ? d.volume : d.delta));

    const bgColors: string[] = mode === 'volume'
      ? sorted.map((_, i) => {
          const t = i / Math.max(sorted.length - 1, 1);
          const r = Math.round(75  + (0   - 75)  * t);
          const g = Math.round(159 + (27  - 159) * t);
          const b = Math.round(255 + (61  - 255) * t);
          return `rgba(${r},${g},${b},0.85)`;
        })
      : sorted.map(d => (d.delta >= 0 ? '#10B98188' : '#EF444488'));

    const borderColors: string[] = mode === 'volume'
      ? bgColors
      : sorted.map(d => (d.delta >= 0 ? '#059669' : '#DC2626'));

    const chartData: ChartData<'bar'> = {
      labels: sorted.map(d => d.label),
      datasets: [{
        label: mode === 'volume' ? 'Search Volume' : 'Growth %',
        data: values,
        backgroundColor: bgColors,
        borderColor: borderColors,
        borderRadius: 4,
        borderWidth: mode === 'volume' ? 0 : 1,
      }],
    };

    const tickCb = mode === 'volume'
      ? (v: string | number) => fmtVolume(Number(v))
      : (v: string | number) => Number(v).toFixed(0) + '%';

    const chartOptions: ChartOptions<'bar'> = {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400 },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltipBase,
          callbacks: {
            label: (item) => {
              const d = sorted[item.dataIndex];
              const growth = `  Growth: ${d.delta >= 0 ? '+' : ''}${d.delta.toFixed(1)}%`;
              const volume = `  Volume: ${fmtVolume(d.volume)}`;
              return mode === 'volume' ? [volume, growth] : [growth, volume];
            },
          },
        },
      },
      scales: {
        x: {
          grid:  { color: 'rgba(0,0,0,0.06)' },
          ticks: { color: '#95A8BC', font: { size: 10 }, callback: tickCb },
        },
        y: {
          grid:  { display: false },
          ticks: { color: '#0D1F35', font: { size: 11 } },
        },
      },
    };

    return { data: chartData, options: chartOptions };
  }, [countryData, mode]);

  return <Bar data={data} options={options} />;
}
