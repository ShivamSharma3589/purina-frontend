import { useState } from 'react';
import GlobalFilterBar from '../components/panels/GlobalFilterBar';
import ModeToggle, { type Mode } from '../components/panels/ModeToggle';
import WorldMap, { useCountryData } from '../components/charts/WorldMap';
import MarketRankingChart from '../components/charts/MarketRankingChart';
import MarketTrendChart from '../components/charts/MarketTrendChart';
import IntentMixByMarketChart from '../components/charts/IntentMixByMarketChart';
import PlatformSplitByMarketChart from '../components/charts/PlatformSplitByMarketChart';
import { useFilters } from '../context/FilterContext';

export default function GlobalView() {
  const { period } = useFilters();
  const countryData = useCountryData(period);

  const [rankingMode,  setRankingMode]  = useState<Mode>('volume');
  const [intentMode,   setIntentMode]   = useState<Mode>('volume');
  const [platformMode, setPlatformMode] = useState<Mode>('volume');

  return (
    <div id="view-global">
      <GlobalFilterBar />

      {/* World demand map */}
      <div className="chart-panel full global-map-panel">
        <div className="panel-hdr">
          <div>
            <div className="panel-title">Search Demand per Market</div>
            <div className="panel-desc">
              Bubble size = search volume &nbsp;&middot;&nbsp; Colour = growth rate &nbsp;&middot;&nbsp; Hover for detail
            </div>
          </div>
          <div className="map-legend">
            <span className="map-leg-item">
              <span
                className="map-leg-swatch"
                style={{ background: 'linear-gradient(to right,#D6E8F5,#4B9FFF,#001B3D)' }}
              />
              Low → High search volume
            </span>
            <span className="map-leg-item">
              <span className="map-leg-dot" style={{ background: '#FFCD11', border: '1px solid #ccc' }} />
              Hover to explore
            </span>
          </div>
        </div>
        <WorldMap countryData={countryData} />
      </div>

      {/* Row 2: Ranking + Trend */}
      <div className="charts-row cmp-row">
        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Market Ranking</div>
              <div className="panel-desc">
                Volume: total search volume by market &nbsp;&middot;&nbsp; Growth: % change vs prior period
              </div>
            </div>
            <ModeToggle mode={rankingMode} onChange={setRankingMode} />
          </div>
          <div className="cmp-chart-wrap global-chart-wrap">
            <MarketRankingChart countryData={countryData} mode={rankingMode} />
          </div>
        </div>

        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Market Volume Trend</div>
              <div className="panel-desc">Monthly search intent volume per market</div>
            </div>
          </div>
          <div className="cmp-chart-wrap global-chart-wrap">
            <MarketTrendChart />
          </div>
        </div>
      </div>

      {/* Row 3: Intent Mix + Platform Split */}
      <div className="charts-row cmp-row">
        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Intent Mix by Market</div>
              <div className="panel-desc">
                Volume: stage % share &nbsp;&middot;&nbsp; Growth: avg % change by stage
              </div>
            </div>
            <ModeToggle mode={intentMode} onChange={setIntentMode} />
          </div>
          <div className="cmp-chart-wrap global-chart-wrap">
            <IntentMixByMarketChart mode={intentMode} />
          </div>
        </div>

        <div className="chart-panel cmp-panel">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Platform Split by Market</div>
              <div className="panel-desc">
                Volume: platform % share &nbsp;&middot;&nbsp; Growth: avg % change by platform
              </div>
            </div>
            <ModeToggle mode={platformMode} onChange={setPlatformMode} />
          </div>
          <div className="cmp-chart-wrap global-chart-wrap">
            <PlatformSplitByMarketChart mode={platformMode} />
          </div>
        </div>
      </div>
    </div>
  );
}
