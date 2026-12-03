import { useState } from 'react';
import BubbleChart from '../components/charts/BubbleChart';
import RadarChart from '../components/charts/RadarChart';
import TrendChart from '../components/charts/TrendChart';
import FunnelChart from '../components/charts/FunnelChart';
import PlatformPulseCards from '../components/panels/PlatformPulseCards';
import MomentumList, { MomentumCount, type MomentumMode } from '../components/panels/MomentumList';

export default function OverviewView() {
  const [momentumMode, setMomentumMode] = useState<MomentumMode>('keyword');

  return (
    <div id="view-overview">

      <section className="dash-section">
        <div className="section-hdr">
          <div>
            <div className="section-title">Platform Pulse</div>
            <div className="section-desc">Search intent signals by discovery platform</div>
          </div>
          <div className="pc-nav">
            <button type="button" className="pc-nav-btn" data-dir="-1" aria-label="Scroll platforms left">&lsaquo;</button>
            <button type="button" className="pc-nav-btn" data-dir="1" aria-label="Scroll platforms right">&rsaquo;</button>
          </div>
        </div>
        <div id="platform-grid" className="platform-grid">
          <PlatformPulseCards />
        </div>
      </section>

      <div className="charts-row">
        <div className="chart-panel wide" id="panel-bubble">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Intent Signal Map</div>
              <div className="panel-desc">Bubble size = volume &middot; Color = platform &middot; X-axis = intent stage</div>
            </div>
            <div id="bubble-platform-chips" className="bubble-chips" />
            <div className="intent-axis-labels">
              <span className="axis-lbl awareness-lbl">Awareness</span>
              <span className="axis-arrow">&rarr;</span>
              <span className="axis-lbl consideration-lbl">Consideration</span>
              <span className="axis-arrow">&rarr;</span>
              <span className="axis-lbl purchase-lbl">Purchase Intent</span>
            </div>
          </div>
          <div className="bubble-wrap">
            <BubbleChart />
          </div>
        </div>

        <div className="chart-panel" id="panel-radar">
          <div className="panel-hdr">
            <div>
              <div className="panel-title">Intent DNA</div>
              <div className="panel-desc">Intent composition by platform</div>
            </div>
            <div className="chart-mini-toggle">
              <button type="button" className="radar-mode-btn active" data-mode="index">Index</button>
              <button type="button" className="radar-mode-btn"        data-mode="volume">Volume %</button>
            </div>
          </div>
          <div className="radar-wrap">
            <RadarChart />
          </div>
        </div>
      </div>

      <div className="chart-panel full" id="panel-trend">
        <div className="panel-hdr">
          <div>
            <div className="panel-title">Signal Volume Trend</div>
            <div className="panel-desc">Weekly search intent volume by platform</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <div className="chart-mini-toggle">
              <button type="button" className="trend-mode-btn active" data-mode="index">Index</button>
              <button type="button" className="trend-mode-btn"        data-mode="volume">Volume</button>
            </div>
            <div className="chart-mini-toggle">
              <button type="button" className="trend-yscale-btn active" data-scale="fixed">Fixed</button>
              <button type="button" className="trend-yscale-btn"        data-scale="dynamic">Dynamic</button>
            </div>
            <div id="trend-legend" className="chart-legend" />
          </div>
        </div>
        <div className="trend-wrap">
          <TrendChart />
        </div>
      </div>

      <div className="charts-row bottom-row">
        <div className="chart-panel" id="panel-funnel">
          <div className="panel-hdr">
            <div className="panel-title">Consumer Journey</div>
            <div className="panel-desc">Volume distribution across intent stages</div>
            <div className="chart-mini-toggle">
              <button type="button" className="funnel-mode-btn active" data-mode="platform">By Platform</button>
              <button type="button" className="funnel-mode-btn"        data-mode="brand">By Brand</button>
            </div>
          </div>
          <div id="funnel-viz">
            <FunnelChart />
          </div>
        </div>

        <div className="chart-panel wide" id="panel-momentum">
          <div className="panel-hdr">
            <div className="panel-title">Signal Momentum</div>
            <div className="panel-desc">Fastest rising &amp; declining search signals</div>
            <div className="chart-mini-toggle">
              {(['keyword', 'category', 'brand'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`mom-mode-btn${momentumMode === m ? ' active' : ''}`}
                  data-mode={m}
                  onClick={() => setMomentumMode(m)}
                >
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="momentum-split">
            <div className="momentum-col">
              <div className="momentum-col-hdr rising-hdr">
                <span>&uarr; Rising</span>
                <span className="m-count" id="rising-count">
                  <MomentumCount kind="rising" mode={momentumMode} />
                </span>
              </div>
              <div id="rising-signals">
                <MomentumList kind="rising" mode={momentumMode} />
              </div>
            </div>
            <div className="momentum-col">
              <div className="momentum-col-hdr declining-hdr">
                <span>&darr; Declining</span>
                <span className="m-count" id="declining-count">
                  <MomentumCount kind="declining" mode={momentumMode} />
                </span>
              </div>
              <div id="declining-signals">
                <MomentumList kind="declining" mode={momentumMode} />
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
