import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { useIntentFunnel } from '../../hooks/useDashboard';
import { INTENT_CONFIG } from '../../config/intentConfig';

const STAGES = ['awareness', 'consideration', 'purchase'] as const;
const STAGE_LABEL: Record<string, string> = {
  awareness: 'Awareness',
  consideration: 'Consideration',
  purchase: 'Purchase Intent',
};

function platformColor(p: string): string {
  return (INTENT_CONFIG.platforms as Record<string, { color: string }>)[p]?.color ?? '#888';
}

const funnelOptions: ChartOptions<'bar'> = {
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
    tooltip: {
      backgroundColor: INTENT_CONFIG.chartDefaults.tooltipBg,
      callbacks: {
        label: (ctx) =>
          `${ctx.dataset.label}: ${Intl.NumberFormat('en', { notation: 'compact' }).format(
            Number(ctx.parsed.x),
          )}`,
      },
    },
  },
  scales: {
    x: {
      stacked: true,
      grid: { color: INTENT_CONFIG.chartDefaults.gridColor },
      ticks: {
        color: INTENT_CONFIG.chartDefaults.tickColor,
        callback: (v) => Intl.NumberFormat('en', { notation: 'compact' }).format(Number(v)),
      },
    },
    y: { stacked: true, grid: { display: false }, ticks: { color: INTENT_CONFIG.chartDefaults.tickColor } },
  },
};

export default function FunnelChart() {
  const { data, isLoading, error } = useIntentFunnel();

  const chartData = useMemo<ChartData<'bar'>>(() => {
    const rows = data?.rows ?? [];

    const platforms = Array.from(new Set(rows.map((r) => r.platform))).sort();
    const matrix = new Map<string, Map<string, number>>();
    for (const p of platforms) matrix.set(p, new Map(STAGES.map((s) => [s, 0])));
    for (const r of rows) {
      const stageMap = matrix.get(r.platform);
      if (!stageMap) continue;
      stageMap.set(r.intent_stage, (stageMap.get(r.intent_stage) ?? 0) + Number(r.volume ?? 0));
    }

    return {
      labels: STAGES.map((s) => STAGE_LABEL[s]),
      datasets: platforms.map((p) => ({
        label: p,
        data: STAGES.map((s) => matrix.get(p)?.get(s) ?? 0),
        backgroundColor: platformColor(p),
        borderWidth: 0,
        borderRadius: 4,
      })),
    };
  }, [data]);

  if (isLoading) return <div className="chart-wrap">Loading…</div>;
  if (error) return <div className="chart-wrap">Failed to load funnel data.</div>;
  if (!chartData.datasets.length) return <div className="chart-wrap">No data.</div>;

  return (
    <div style={{ position: 'relative', height: 280 }}>
      <Bar data={chartData} options={funnelOptions} />
    </div>
  );
}
