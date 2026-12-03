import { useMemo } from 'react';
import { Bubble } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { useFilteredSignals, type SignalRow } from '../../hooks/useSignals';
import { INTENT_CONFIG } from '../../config/intentConfig';

const INTENT_ORDER = ['awareness', 'consideration', 'purchase'] as const;
const INTENT_LABEL: Record<string, string> = {
  awareness: 'Awareness',
  consideration: 'Consideration',
  purchase: 'Purchase Intent',
};

function platformColor(p: string): string {
  return (INTENT_CONFIG.platforms as Record<string, { color: string }>)[p]?.color ?? '#888';
}

function buildBubbleData(signals: SignalRow[]): ChartData<'bubble'> {
  const maxVol = signals.reduce((m, s) => Math.max(m, Number(s.volume ?? 0)), 1);

  const byPlatform = new Map<string, { x: number; y: number; r: number }[]>();
  for (const s of signals) {
    const stageIdx = INTENT_ORDER.indexOf(s.intentStage as (typeof INTENT_ORDER)[number]);
    if (stageIdx < 0 || !s.platform) continue;
    const vol = Number(s.volume ?? 0);
    if (!vol) continue;

    const jitter = (Math.random() - 0.5) * 0.6;
    const radius = 4 + Math.sqrt(vol / maxVol) * 28;
    const list = byPlatform.get(s.platform) ?? [];
    list.push({ x: stageIdx + jitter, y: vol, r: radius });
    byPlatform.set(s.platform, list);
  }

  return {
    datasets: Array.from(byPlatform.entries()).map(([platform, data]) => ({
      label: platform,
      data,
      backgroundColor: platformColor(platform) + 'AA',
      borderColor: platformColor(platform),
      borderWidth: 1,
    })),
  };
}

const bubbleOptions: ChartOptions<'bubble'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
    tooltip: {
      backgroundColor: INTENT_CONFIG.chartDefaults.tooltipBg,
      callbacks: {
        title: (items) => {
          const x = items[0]?.parsed?.x;
          if (x == null) return '';
          const idx = Math.round(x);
          return INTENT_LABEL[INTENT_ORDER[idx]] ?? '';
        },
        label: (ctx) =>
          `${ctx.dataset.label}: ${Intl.NumberFormat('en', { notation: 'compact' }).format(
            Number(ctx.parsed.y ?? 0),
          )}`,
      },
    },
  },
  scales: {
    x: {
      min: -0.5,
      max: INTENT_ORDER.length - 0.5,
      ticks: {
        color: INTENT_CONFIG.chartDefaults.tickColor,
        stepSize: 1,
        callback: (v) => INTENT_LABEL[INTENT_ORDER[Number(v)]] ?? '',
      },
      grid: { color: INTENT_CONFIG.chartDefaults.gridColor },
    },
    y: {
      type: 'logarithmic',
      grid: { color: INTENT_CONFIG.chartDefaults.gridColor },
      ticks: {
        color: INTENT_CONFIG.chartDefaults.tickColor,
        callback: (v) => Intl.NumberFormat('en', { notation: 'compact' }).format(Number(v)),
      },
    },
  },
};

export default function BubbleChart() {
  const { signals, isLoading, error } = useFilteredSignals();
  const chartData = useMemo(() => buildBubbleData(signals), [signals]);

  if (isLoading) return <div className="chart-wrap">Loading…</div>;
  if (error) return <div className="chart-wrap">Failed to load signal data.</div>;
  if (!chartData.datasets.length) return <div className="chart-wrap">No data.</div>;

  return (
    <div style={{ position: 'relative', height: 360 }}>
      <Bubble data={chartData} options={bubbleOptions} />
    </div>
  );
}
