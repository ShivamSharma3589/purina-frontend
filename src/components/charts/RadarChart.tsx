import { useMemo } from 'react';
import { Radar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { usePlatformPulse } from '../../hooks/useDashboard';
import { INTENT_CONFIG } from '../../config/intentConfig';

const AXES = ['awareness_pct', 'consideration_pct', 'purchase_pct'] as const;
const AXIS_LABELS = ['Awareness', 'Consideration', 'Purchase Intent'];

function platformColor(p: string): string {
  return (INTENT_CONFIG.platforms as Record<string, { color: string }>)[p]?.color ?? '#888';
}

const radarOptions: ChartOptions<'radar'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
    tooltip: {
      backgroundColor: INTENT_CONFIG.chartDefaults.tooltipBg,
      callbacks: { label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.parsed.r).toFixed(1)}%` },
    },
  },
  scales: {
    r: {
      angleLines: { color: INTENT_CONFIG.chartDefaults.gridColor },
      grid: { color: INTENT_CONFIG.chartDefaults.gridColor },
      pointLabels: { color: INTENT_CONFIG.chartDefaults.tickColor, font: { size: 11 } },
      ticks: { display: false },
      suggestedMin: 0,
      suggestedMax: 100,
    },
  },
};

export default function RadarChart() {
  const { data, isLoading, error } = usePlatformPulse();

  const chartData = useMemo<ChartData<'radar'>>(() => {
    const rows = data?.rows ?? [];
    return {
      labels: AXIS_LABELS,
      datasets: rows.map((row) => ({
        label: row.platform,
        data: AXES.map((a) => Number(row[a] ?? 0)),
        borderColor: platformColor(row.platform),
        backgroundColor: platformColor(row.platform) + '33',
        borderWidth: 2,
        pointRadius: 3,
      })),
    };
  }, [data]);

  if (isLoading) return <div className="chart-wrap">Loading…</div>;
  if (error) return <div className="chart-wrap">Failed to load platform pulse.</div>;
  if (!chartData.datasets.length) return <div className="chart-wrap">No data.</div>;

  return (
    <div style={{ position: 'relative', height: 320 }}>
      <Radar data={chartData} options={radarOptions} />
    </div>
  );
}
