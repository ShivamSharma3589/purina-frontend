import { useMemo } from 'react';
import { useFilteredSignals } from '../../hooks/useSignals';
import { fmtVolume } from '../../lib/format';

const DASH = '—';

export default function SummaryBar() {
  const { signals, isLoading } = useFilteredSignals();

  const stats = useMemo(() => {
    if (!signals.length) {
      return {
        active: 0,
        rising: 0,
        declining: 0,
        totalVolume: 0,
        topCategory: null as string | null,
        hotPlatform: null as string | null,
      };
    }

    let rising = 0;
    let declining = 0;
    let totalVolume = 0;
    const catVol = new Map<string, number>();
    const platDelta = new Map<string, number>();
    const platCount = new Map<string, number>();

    for (const s of signals) {
      const vol = Number(s.volume ?? 0);
      const delta = Number(s.delta ?? 0);
      totalVolume += vol;
      if (s.momentum === 'rising') rising += 1;
      else if (s.momentum === 'declining') declining += 1;

      const cat = s.category || 'Uncategorized';
      catVol.set(cat, (catVol.get(cat) ?? 0) + vol);

      const plat = s.platform || '—';
      platDelta.set(plat, (platDelta.get(plat) ?? 0) + delta);
      platCount.set(plat, (platCount.get(plat) ?? 0) + 1);
    }

    const topCategory =
      Array.from(catVol.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    const hotPlatform =
      Array.from(platDelta.entries())
        .map(([p, d]) => [p, d / (platCount.get(p) || 1)] as [string, number])
        .sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    return {
      active: signals.length,
      rising,
      declining,
      totalVolume,
      topCategory,
      hotPlatform,
    };
  }, [signals]);

  const show = (v: number | string | null) =>
    isLoading || v === null || v === undefined ? DASH : v;

  return (
    <div id="summary-bar">
      <div className="sum-metric">
        <div className="sum-val" id="sum-signals">{show(stats.active)}</div>
        <div className="sum-lbl">Active Signals</div>
      </div>
      <div className="sum-div"></div>
      <div className="sum-metric">
        <div className="sum-val rising-val" id="sum-rising">{show(stats.rising)}</div>
        <div className="sum-lbl">Rising Trends</div>
      </div>
      <div className="sum-div"></div>
      <div className="sum-metric">
        <div className="sum-val declining-val" id="sum-declining">{show(stats.declining)}</div>
        <div className="sum-lbl">Declining</div>
      </div>
      <div className="sum-div"></div>
      <div className="sum-metric">
        <div className="sum-val" id="sum-volume">
          {isLoading ? DASH : fmtVolume(stats.totalVolume)}
        </div>
        <div className="sum-lbl">Total Signal Volume</div>
      </div>
      <div className="sum-div"></div>
      <div className="sum-metric">
        <div className="sum-val" id="sum-top-cat" title={stats.topCategory ?? ''}>
          {show(stats.topCategory ? stats.topCategory.split(' ')[0] : null)}
        </div>
        <div className="sum-lbl">Top Category</div>
      </div>
      <div className="sum-div"></div>
      <div className="sum-metric">
        <div className="sum-val hot-platform-val" id="sum-hot-platform">
          {show(stats.hotPlatform)}
        </div>
        <div className="sum-lbl">Hottest Platform</div>
      </div>
    </div>
  );
}
