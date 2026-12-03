import { useMemo, useState } from 'react';
import ModeToggle, { type Mode } from '../components/panels/ModeToggle';
import SignalHeatmap from '../components/charts/SignalHeatmap';
import BrandRankingChart from '../components/charts/BrandRankingChart';
import MarketBreakdownChart from '../components/charts/MarketBreakdownChart';
import BrandIntentMixChart from '../components/charts/BrandIntentMixChart';
import BrandVolumeTrendChart from '../components/charts/BrandVolumeTrendChart';
import { useFilteredSignals } from '../hooks/useSignals';

const PLATFORMS = ['Google', 'TikTok', 'Amazon', 'Pinterest', 'Instagram', 'YouTube', 'ChatGPT'] as const;

export default function CompareView() {
  const { signals, isLoading } = useFilteredSignals();

  const markets = useMemo(
    () => Array.from(new Set(signals.map(s => s.country).filter((c): c is string => !!c))).sort(),
    [signals],
  );

  const [bmhmMode, setBmhmMode]       = useState<Mode>('volume');
  const [rankingMode, setRankingMode] = useState<Mode>('volume');
  const [marketMode, setMarketMode]   = useState<Mode>('volume');
  const [intentMode, setIntentMode]   = useState<Mode>('volume');
  const [bphmMode, setBphmMode]       = useState<Mode>('volume');

  if (isLoading) {
    return <div style={{ padding: 24, color: '#95A8BC' }}>Loading…</div>;
  }
  if (!signals.length) {
    return <div style={{ padding: 24, color: '#95A8BC' }}>No signals match the current filters.</div>;
  }

  return (
    <div id="view-compare">
      {/* Brand × Market Heatmap */}
      <div className="chart-panel full cmp-panel">
        <div className="panel-hdr">
          <div>
            <div className="panel-title">Brand &times; Market Signal Heatmap</div>
            <div className="panel-desc">Search volume per brand across markets</div>
          </div>
          <ModeToggle mode={bmhmMode} onChange={setBmhmMode} />
        </div>
        <SignalHeatmap signals={signals} colKey="country" cols={markets} mode={bmhmMode} />
      </div>

      {/* Row: Brand Ranking + Market Breakdown */}
      <div className="charts-row cmp-row">
        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Brand Ranking</div>
              <div className="panel-desc">Total search volume by brand</div>
            </div>
            <ModeToggle mode={rankingMode} onChange={setRankingMode} />
          </div>
          <div className="cmp-chart-wrap">
            <BrandRankingChart signals={signals} mode={rankingMode} />
          </div>
        </div>

        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Market Breakdown by Brand</div>
              <div className="panel-desc">Top 6 brands compared across markets</div>
            </div>
            <ModeToggle mode={marketMode} onChange={setMarketMode} />
          </div>
          <div className="cmp-chart-wrap">
            <MarketBreakdownChart signals={signals} mode={marketMode} />
          </div>
        </div>
      </div>

      {/* Row: Brand Intent Mix + Brand × Platform Heatmap */}
      <div className="charts-row cmp-row">
        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Brand Intent Mix</div>
              <div className="panel-desc">
                Volume: intent stage share per brand &nbsp;&middot;&nbsp; Growth: avg % change by stage
              </div>
            </div>
            <ModeToggle mode={intentMode} onChange={setIntentMode} />
          </div>
          <div className="cmp-chart-wrap">
            <BrandIntentMixChart signals={signals} mode={intentMode} />
          </div>
        </div>

        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Brand &times; Platform Signal Heatmap</div>
              <div className="panel-desc">Which brands are dominating which platforms</div>
            </div>
            <ModeToggle mode={bphmMode} onChange={setBphmMode} />
          </div>
          <SignalHeatmap signals={signals} colKey="platform" cols={PLATFORMS} mode={bphmMode} />
        </div>
      </div>

      {/* Brand Volume Trend */}
      <div className="chart-panel full cmp-panel" id="panel-brand-trend">
        <div className="panel-hdr">
          <div>
            <div className="panel-title">Brand Volume Trend</div>
            <div className="panel-desc">Monthly search intent volume per brand · top 8 by volume</div>
          </div>
        </div>
        <div className="trend-wrap">
          <BrandVolumeTrendChart signals={signals} />
        </div>
      </div>
    </div>
  );
}
