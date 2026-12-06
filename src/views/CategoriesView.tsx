import { useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import type { ChartData, ChartOptions, TooltipItem } from 'chart.js';
import { INTENT_CONFIG } from '../config/intentConfig';
import { fmtVolume, platformColor } from '../lib/format';
import { useFilteredSignals, type SignalRow } from '../hooks/useSignals';
import { useFilters, useFilterDispatch } from '../context/FilterContext';

// ── Palette / helpers ────────────────────────────────────────────
const CAT_PALETTE = [
  '#4B9FFF', '#8B5CF6', '#10B981', '#F59E0B',
  '#EF4444', '#EC4899', '#06B6D4', '#84CC16',
];

type Mode = 'volume' | 'growth';

interface Dim {
  field: 'category' | 'subCategory';
  groups: string[];
  label: string;          // 'Category' | 'Sub-Category'
  scopeLabel: string | null;
}

/**
 * Break down by category, except once the active filters have narrowed the
 * signal set to a single category — then pivot one level deeper and break
 * down by sub-category (mirrors _groupDimension in nestle/modules/categories.js).
 */
function useGroupDim(signals: SignalRow[]): Dim {
  return useMemo<Dim>(() => {
    const cats = Array.from(new Set(signals.map((s) => s.category).filter(Boolean) as string[]));
    if (cats.length === 1) {
      const subs = Array.from(new Set(signals.map((s) => s.subCategory).filter(Boolean) as string[])).sort();
      return { field: 'subCategory', groups: subs, label: 'Sub-Category', scopeLabel: cats[0] };
    }
    return { field: 'category', groups: cats.sort(), label: 'Category', scopeLabel: null };
  }, [signals]);
}

function scopeNote(dim: Dim, desc: string) {
  return dim.scopeLabel ? `Within ${dim.scopeLabel} · ${desc}` : desc;
}

function growthColor(v: number): string {
  return v >= 0 ? (v > 10 ? '#059669' : '#10B981') : (v < -10 ? '#DC2626' : '#EF4444');
}

const tooltipBase = {
  backgroundColor: '#001B3D',
  titleColor: '#fff',
  bodyColor: '#CBD5E1',
  padding: 10,
} as const;

// Pre-bucket signals by dim.field once so charts don't re-scan the full list
// per group × per series. Reduces the O(N × G × S) scans in each panel to O(N).
function useGroups(signals: SignalRow[], dim: Dim): Map<string, SignalRow[]> {
  return useMemo(() => {
    const m = new Map<string, SignalRow[]>();
    for (const s of signals) {
      const k = s[dim.field];
      if (!k) continue;
      const arr = m.get(k);
      if (arr) arr.push(s);
      else m.set(k, [s]);
    }
    return m;
  }, [signals, dim]);
}

function catStats(groups: Map<string, SignalRow[]>, dim: Dim) {
  return dim.groups.map((key) => {
    const cs  = groups.get(key) ?? [];
    const vol = cs.reduce((a, s) => a + (s.volume ?? 0), 0);
    const avg = cs.length ? cs.reduce((a, s) => a + (s.delta ?? 0), 0) / cs.length : 0;
    return { key, cs, vol, avg };
  });
}

// ── Drill helpers ────────────────────────────────────────────────
// Replace a filter facet with a single value (CLEAR + TOGGLE). The returned
// object is stable across renders since `dispatch` from useReducer is stable,
// so downstream memoised chart options don't invalidate on every render.

function useDrill() {
  const dispatch = useFilterDispatch();
  return useMemo(() => {
    const setSingle = (facet: 'category' | 'subCategory', value: string | null) => {
      dispatch({ type: 'CLEAR', facet });
      if (value) dispatch({ type: 'TOGGLE', facet, value });
    };
    return {
      drillInto: (dim: Dim, key: string) => {
        if (dim.field === 'category') {
          setSingle('category', key);
          setSingle('subCategory', null);
        } else {
          setSingle('subCategory', key);
        }
      },
      reset: () => {
        setSingle('category', null);
        setSingle('subCategory', null);
      },
      clearSub: () => setSingle('subCategory', null),
    };
  }, [dispatch]);
}

// ── Toggle button ────────────────────────────────────────────────
function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div className="hm-toggle">
      <button
        type="button"
        className={`hm-toggle-btn ${mode === 'volume' ? 'active' : ''}`}
        onClick={() => onChange('volume')}
      >Volume</button>
      <button
        type="button"
        className={`hm-toggle-btn ${mode === 'growth' ? 'active' : ''}`}
        onClick={() => onChange('growth')}
      >Growth</button>
    </div>
  );
}

// ── Drill bar ────────────────────────────────────────────────────
function DrillBar() {
  const { filters } = useFilters();
  const { reset, clearSub } = useDrill();
  const cat = filters.category.length    === 1 ? filters.category[0]    : null;
  const sub = filters.subCategory.length === 1 ? filters.subCategory[0] : null;

  if (!cat) return <div id="cat-drill-bar" className="cat-drill-bar empty" />;
  return (
    <div id="cat-drill-bar" className="cat-drill-bar">
      <span className="cat-drill-crumb" onClick={reset}>All Categories</span>
      <span className="cat-drill-sep">&#8250;</span>
      {sub ? (
        <>
          <span className="cat-drill-crumb" onClick={clearSub}>{cat}</span>
          <span className="cat-drill-sep">&#8250;</span>
          <span className="cat-drill-crumb current">{sub}</span>
        </>
      ) : (
        <span className="cat-drill-crumb current">{cat}</span>
      )}
    </div>
  );
}

// ── 1. Ranking ───────────────────────────────────────────────────
function RankingChart({ signals, dim }: { signals: SignalRow[]; dim: Dim }) {
  const [mode, setMode] = useState<Mode>('volume');
  const { drillInto } = useDrill();
  const groups = useGroups(signals, dim);
  const isVol = mode === 'volume';

  const { data, sorted } = useMemo(() => {
    const stats = catStats(groups, dim);
    const s = [...stats].sort((a, b) => (isVol ? b.vol - a.vol : b.avg - a.avg));
    const labels = s.map((d) => d.key);
    const values = s.map((d) => (isVol ? d.vol : parseFloat(d.avg.toFixed(2))));
    const bg = s.map((d) => (isVol
      ? CAT_PALETTE[dim.groups.indexOf(d.key) % CAT_PALETTE.length] + 'AA'
      : growthColor(d.avg) + '88'));
    const bd = s.map((d) => (isVol
      ? CAT_PALETTE[dim.groups.indexOf(d.key) % CAT_PALETTE.length]
      : growthColor(d.avg)));
    return {
      sorted: s,
      data: {
        labels,
        datasets: [{
          label: isVol ? 'Signal Volume' : 'Avg Growth %',
          data: values,
          backgroundColor: bg,
          borderColor: bd,
          borderWidth: 1,
          borderRadius: 4,
        }],
      } as ChartData<'bar'>,
    };
  }, [groups, dim, isVol]);

  const options = useMemo<ChartOptions<'bar'>>(() => ({
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 350 },
    onClick: (_e, els) => {
      if (els.length) drillInto(dim, sorted[els[0].index].key);
    },
    onHover: (e, els) => {
      const t = e.native?.target as HTMLElement | null;
      if (t) t.style.cursor = els.length ? 'pointer' : 'default';
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipBase,
        mode: 'index',
        callbacks: {
          label: (item: TooltipItem<'bar'>) => {
            const d = sorted[item.dataIndex];
            const sign = d.avg >= 0 ? '+' : '';
            return isVol
              ? `  Volume: ${fmtVolume(d.vol)}  |  Avg Growth: ${sign}${d.avg.toFixed(1)}%`
              : `  Growth: ${sign}${d.avg.toFixed(1)}%  |  Volume: ${fmtVolume(d.vol)}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(0,0,0,0.06)' },
        ticks: {
          color: '#95A8BC', font: { size: 11 },
          callback: (v) => (isVol ? fmtVolume(Number(v)) : Number(v).toFixed(0) + '%'),
        },
      },
      y: { grid: { display: false }, ticks: { color: '#0D1F35', font: { size: 12 } } },
    },
  }), [dim, isVol, drillInto, sorted]);

  return (
    <div className="chart-panel full cmp-panel">
      <div className="panel-hdr">
        <div>
          <div className="panel-title">{isVol ? `${dim.label} Volume Ranking` : `${dim.label} Growth Ranking`}</div>
          <div className="panel-desc">{scopeNote(dim, isVol
            ? 'Total signal volume · hover for average growth %'
            : 'Average % change vs prior period · hover for total volume')}
          </div>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>
      <div className="cmp-chart-wrap cat-rank-wrap">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

// ── Shared options builder for horizontal stacked/grouped breakdowns ────
function makeBreakdownOptions(dim: Dim, isVol: boolean, drillInto: (d: Dim, k: string) => void): ChartOptions<'bar'> {
  return {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 350 },
    onClick: (_e, els) => { if (els.length) drillInto(dim, dim.groups[els[0].index]); },
    onHover: (e, els) => {
      const t = e.native?.target as HTMLElement | null;
      if (t) t.style.cursor = els.length ? 'pointer' : 'default';
    },
    plugins: {
      legend: { position: 'bottom', labels: { color: '#4D6680', font: { size: 11 }, boxWidth: 10, padding: 10 } },
      tooltip: {
        ...tooltipBase,
        mode: 'index',
        callbacks: {
          label: (item: TooltipItem<'bar'>) => {
            const v = item.parsed.x ?? 0;
            return isVol
              ? `  ${item.dataset.label}: ${v}%`
              : `  ${item.dataset.label}: ${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
          },
        },
      },
    },
    scales: {
      x: {
        stacked: isVol, max: isVol ? 100 : undefined,
        grid: { color: 'rgba(0,0,0,0.06)' },
        ticks: {
          color: '#95A8BC', font: { size: 11 },
          callback: (v) => (isVol ? v + '%' : Number(v).toFixed(0) + '%'),
        },
      },
      y: { stacked: isVol, grid: { display: false }, ticks: { color: '#0D1F35', font: { size: 11 } } },
    },
  };
}

// ── 2. Intent Mix ────────────────────────────────────────────────
function IntentMixChart({ signals, dim }: { signals: SignalRow[]; dim: Dim }) {
  const [mode, setMode] = useState<Mode>('volume');
  const isVol = mode === 'volume';
  const { drillInto } = useDrill();
  const groups = useGroups(signals, dim);

  // Intent mix uses volume-weighted % (not simple count) for Volume mode
  const data = useMemo<ChartData<'bar'>>(() => {
    const stagesCfg = INTENT_CONFIG.intentStages;
    const stages = ['awareness', 'consideration', 'purchase'] as const;
    const datasets = stages.map((st) => ({
      label: stagesCfg[st].label,
      data: dim.groups.map((g) => {
        const cs = groups.get(g) ?? [];
        if (isVol) {
          const total = cs.reduce((a, s) => a + (s.volume ?? 0), 0) || 1;
          const subV  = cs.reduce((a, s) => a + (s.intentStage === st ? (s.volume ?? 0) : 0), 0);
          return Math.round((subV / total) * 100);
        }
        let sum = 0, n = 0;
        for (const s of cs) if (s.intentStage === st) { sum += (s.delta ?? 0); n++; }
        return n ? parseFloat((sum / n).toFixed(1)) : 0;
      }),
      backgroundColor: stagesCfg[st].color + 'AA',
      borderColor:     stagesCfg[st].color,
      borderWidth: 1,
      borderRadius: isVol ? 0 : 3,
    }));
    return { labels: dim.groups, datasets };
  }, [groups, dim, isVol]);

  const options = useMemo(() => makeBreakdownOptions(dim, isVol, drillInto), [dim, isVol, drillInto]);

  return (
    <div className="chart-panel cmp-panel">
      <div className="panel-hdr">
        <div>
          <div className="panel-title">{isVol ? 'Intent Stage Mix' : 'Intent Stage Growth'}</div>
          <div className="panel-desc">{scopeNote(dim, isVol
            ? `Volume % split across Awareness · Consideration · Purchase per ${dim.label.toLowerCase()}`
            : `Average growth % per intent stage, by ${dim.label.toLowerCase()} — which stages are accelerating?`)}
          </div>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>
      <div className="cmp-chart-wrap cat-mix-wrap">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

// ── 3. Platform Mix ──────────────────────────────────────────────
function PlatformMixChart({ signals, dim }: { signals: SignalRow[]; dim: Dim }) {
  const [mode, setMode] = useState<Mode>('volume');
  const isVol = mode === 'volume';
  const { drillInto } = useDrill();
  const groups = useGroups(signals, dim);

  const platforms = useMemo(() => {
    const present = new Set<string>();
    for (const s of signals) if (s.platform) present.add(s.platform);
    return Object.keys(INTENT_CONFIG.platforms).filter((p) => present.has(p));
  }, [signals]);

  const data = useMemo<ChartData<'bar'>>(() => {
    const datasets = platforms.map((plt) => ({
      label: plt,
      data: dim.groups.map((g) => {
        const cs = groups.get(g) ?? [];
        if (isVol) {
          let hits = 0;
          for (const s of cs) if (s.platform === plt) hits++;
          return Math.round((hits / (cs.length || 1)) * 100);
        }
        let sum = 0, n = 0;
        for (const s of cs) if (s.platform === plt) { sum += (s.delta ?? 0); n++; }
        return n ? parseFloat((sum / n).toFixed(1)) : 0;
      }),
      backgroundColor: platformColor(plt) + 'AA',
      borderColor:     platformColor(plt),
      borderWidth: 1,
      borderRadius: isVol ? 0 : 3,
    }));
    return { labels: dim.groups, datasets };
  }, [groups, dim, isVol, platforms]);

  const options = useMemo(() => makeBreakdownOptions(dim, isVol, drillInto), [dim, isVol, drillInto]);

  return (
    <div className="chart-panel cmp-panel">
      <div className="panel-hdr">
        <div>
          <div className="panel-title">{isVol ? 'Platform Distribution' : `Platform Growth by ${dim.label}`}</div>
          <div className="panel-desc">{scopeNote(dim, isVol
            ? `Signal share by platform for each ${dim.label.toLowerCase()}`
            : 'Average growth % per platform — where is momentum building?')}
          </div>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>
      <div className="cmp-chart-wrap cat-mix-wrap">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

// ── 4. Momentum ──────────────────────────────────────────────────
function MomentumMixChart({ signals, dim }: { signals: SignalRow[]; dim: Dim }) {
  const [mode, setMode] = useState<Mode>('volume');
  const isVol = mode === 'volume';
  const { drillInto } = useDrill();
  const groups = useGroups(signals, dim);

  const data = useMemo<ChartData<'bar'>>(() => {
    const momCfg = INTENT_CONFIG.momentum;
    if (isVol) {
      const datasets = (['rising', 'stable', 'declining'] as const).map((m) => ({
        label: momCfg[m].label,
        data: dim.groups.map((g) => {
          const cs = groups.get(g) ?? [];
          let hits = 0;
          for (const s of cs) if (s.momentum === m) hits++;
          return Math.round((hits / (cs.length || 1)) * 100);
        }),
        backgroundColor: momCfg[m].color + 'AA',
        borderColor:     momCfg[m].color,
        borderWidth: 1,
      }));
      return { labels: dim.groups, datasets };
    }
    const avgDeltaFor = (g: string, kind: 'rising' | 'declining') => {
      const cs = groups.get(g) ?? [];
      let sum = 0, n = 0;
      for (const s of cs) if (s.momentum === kind) { sum += (s.delta ?? 0); n++; }
      return n ? parseFloat((sum / n).toFixed(1)) : 0;
    };
    const datasets = [
      {
        label: 'Rising — avg growth',
        data: dim.groups.map((g) => avgDeltaFor(g, 'rising')),
        backgroundColor: '#10B98188', borderColor: '#10B981', borderWidth: 1, borderRadius: 3,
      },
      {
        label: 'Declining — avg loss',
        data: dim.groups.map((g) => avgDeltaFor(g, 'declining')),
        backgroundColor: '#EF444488', borderColor: '#EF4444', borderWidth: 1, borderRadius: 3,
      },
    ];
    return { labels: dim.groups, datasets };
  }, [groups, dim, isVol]);

  const options = useMemo<ChartOptions<'bar'>>(() => {
    const stacked = isVol;
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 350 },
      onClick: (_e, els) => { if (els.length) drillInto(dim, dim.groups[els[0].index]); },
      onHover: (e, els) => {
        const t = e.native?.target as HTMLElement | null;
        if (t) t.style.cursor = els.length ? 'pointer' : 'default';
      },
      plugins: {
        legend: { position: 'bottom', labels: { color: '#4D6680', font: { size: 11 }, boxWidth: 10, padding: 10 } },
        tooltip: {
          ...tooltipBase,
          mode: 'index',
          callbacks: {
            label: (item: TooltipItem<'bar'>) => {
              const v = item.parsed.x ?? 0;
              return isVol
                ? `  ${item.dataset.label}: ${v}%`
                : `  ${item.dataset.label}: ${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked, max: isVol ? 100 : undefined,
          grid: { color: 'rgba(0,0,0,0.06)' },
          ticks: {
            color: '#95A8BC', font: { size: 11 },
            callback: (v) => (isVol ? v + '%' : Number(v).toFixed(0) + '%'),
          },
        },
        y: { stacked, grid: { display: false }, ticks: { color: '#0D1F35', font: { size: 11 } } },
      },
    };
  }, [dim, isVol, drillInto]);

  return (
    <div className="chart-panel cmp-panel">
      <div className="panel-hdr">
        <div>
          <div className="panel-title">{isVol ? 'Momentum Distribution' : 'Signal Momentum Rates'}</div>
          <div className="panel-desc">{scopeNote(dim, isVol
            ? `Rising · Stable · Declining % of signals per ${dim.label.toLowerCase()}`
            : `Average growth rate for rising vs declining signals per ${dim.label.toLowerCase()}`)}
          </div>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>
      <div className="cmp-chart-wrap cat-mix-wrap">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

// ── 5. Category × Market Heatmap ─────────────────────────────────
function volCellColor(t: number, hex: string): string {
  const r2 = parseInt(hex.slice(1, 3), 16);
  const g2 = parseInt(hex.slice(3, 5), 16);
  const b2 = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.round(240 + (r2 - 240) * t)},${Math.round(245 + (g2 - 245) * t)},${Math.round(248 + (b2 - 248) * t)})`;
}
function deltaCellColor(delta: number, absMax: number): string {
  const t = Math.min(Math.abs(delta) / absMax, 1);
  return delta >= 0
    ? `rgb(${Math.round(255 + (5 - 255) * t)},${Math.round(255 + (150 - 255) * t)},${Math.round(255 + (105 - 255) * t)})`
    : `rgb(${Math.round(255 + (220 - 255) * t)},${Math.round(255 + (38 - 255) * t)},${Math.round(255 + (38 - 255) * t)})`;
}

function MarketHeatmap({ signals, dim }: { signals: SignalRow[]; dim: Dim }) {
  const [mode, setMode] = useState<Mode>('volume');
  const isVol = mode === 'volume';
  const { drillInto } = useDrill();

  // Build the matrix in a single O(N) pass over signals rather than
  // O(G × M × N) via nested filter loops.
  const { markets, matrix, maxVol, maxAbsDelta } = useMemo(() => {
    const mktSet = new Set<string>();
    for (const s of signals) if (s.country) mktSet.add(s.country);
    const mkts = Array.from(mktSet).sort();
    const groupSet = new Set(dim.groups);

    // Initialise matrix cells
    const m: Record<string, Record<string, { v: number; d: number | null; n: number }>> = {};
    const dsum: Record<string, Record<string, number>> = {};
    dim.groups.forEach((g) => {
      m[g] = {}; dsum[g] = {};
      mkts.forEach((mkt) => {
        m[g][mkt] = { v: 0, d: null, n: 0 };
        dsum[g][mkt] = 0;
      });
    });

    // Single accumulation pass
    for (const s of signals) {
      const g = s[dim.field];
      const mkt = s.country;
      if (!g || !mkt || !groupSet.has(g) || !mktSet.has(mkt)) continue;
      const cell = m[g][mkt];
      cell.v += (s.volume ?? 0);
      cell.n += 1;
      dsum[g][mkt] += (s.delta ?? 0);
    }

    let mv = 0, mad = 0;
    dim.groups.forEach((g) => {
      mkts.forEach((mkt) => {
        const cell = m[g][mkt];
        cell.d = cell.n ? dsum[g][mkt] / cell.n : null;
        if (cell.v > mv) mv = cell.v;
        if (cell.d !== null && Math.abs(cell.d) > mad) mad = Math.abs(cell.d);
      });
    });
    return { markets: mkts, matrix: m, maxVol: mv, maxAbsDelta: mad };
  }, [signals, dim]);

  return (
    <div className="chart-panel cmp-panel">
      <div className="panel-hdr">
        <div>
          <div className="panel-title">{isVol ? `${dim.label} × Market Heatmap` : `${dim.label} × Market Growth`}</div>
          <div className="panel-desc">{scopeNote(dim, isVol
            ? `Signal volume per ${dim.label.toLowerCase()} across markets`
            : `Average growth % per ${dim.label.toLowerCase()} across markets — green = accelerating`)}
          </div>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>
      <div className="hm-container cat-hm-wrap">
        <table className="cat-hm-table">
          <thead>
            <tr>
              <th className="cat-hm-th-label" />
              {markets.map((m) => <th key={m} className="cat-hm-th">{m}</th>)}
            </tr>
          </thead>
          <tbody>
            {dim.groups.map((g, ri) => {
              const rowColor = CAT_PALETTE[ri % CAT_PALETTE.length];
              return (
                <tr key={g}>
                  <td
                    className="cat-hm-row-label"
                    style={{ color: rowColor, cursor: 'pointer' }}
                    title={`Drill into ${g}`}
                    onClick={() => drillInto(dim, g)}
                  >{g}</td>
                  {markets.map((mkt) => {
                    const { v, d, n } = matrix[g][mkt];
                    let bg: string, fg: string, label: string;
                    if (isVol) {
                      const t = maxVol > 0 ? v / maxVol : 0;
                      bg = volCellColor(t, rowColor);
                      fg = t > 0.45 ? '#fff' : '#0D1F35';
                      label = v > 0 ? fmtVolume(v) : '—';
                    } else if (n === 0 || d === null) {
                      bg = '#F0F4F8'; fg = '#C0CDD8'; label = '—';
                    } else {
                      bg = deltaCellColor(d, maxAbsDelta || 1);
                      fg = Math.abs(d) > maxAbsDelta * 0.5 ? '#fff' : '#0D1F35';
                      label = (d >= 0 ? '+' : '') + d.toFixed(1) + '%';
                    }
                    const tip = isVol
                      ? `${g} · ${mkt}: ${fmtVolume(v)}`
                      : `${g} · ${mkt}: ${n > 0 && d !== null ? (d >= 0 ? '+' : '') + d.toFixed(1) + '%' : 'no data'}`;
                    return (
                      <td
                        key={mkt}
                        className="cat-hm-cell"
                        style={{ background: bg, color: fg }}
                        title={tip}
                      >{label}</td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── 6. Category Volume Trend ─────────────────────────────────────
const TREND_PALETTE = [
  '#4285F4', '#FF6B35', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#EF4444', '#F97316',
];

function CategoryTrendChart({ signals }: { signals: SignalRow[] }) {
  const chart = useMemo<ChartData<'line'> | null>(() => {
    const groups: Record<string, number[]> = {};
    let trendLen = 0;
    signals.forEach((s) => {
      const key = s.category || 'Other';
      const trend = s.trend ?? [];
      trendLen = Math.max(trendLen, trend.length);
      if (!groups[key]) groups[key] = [];
      trend.forEach((v, i) => { groups[key][i] = (groups[key][i] ?? 0) + (v ?? 0); });
    });
    if (!trendLen || !Object.keys(groups).length) return null;

    const series = Object.entries(groups)
      .map(([label, data]) => ({ label, data, total: data.reduce((a, v) => a + (v ?? 0), 0) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const now = new Date();
    const labels = Array.from({ length: trendLen }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (trendLen - 1 - i), 1);
      return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
    });

    const datasets = series.map(({ label, data }, idx) => {
      const color = TREND_PALETTE[idx % TREND_PALETTE.length];
      const padded = Array.from({ length: trendLen }, (_, i) => data[i] ?? 0);
      return {
        label,
        data: padded,
        borderColor: color,
        backgroundColor: color + '22',
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.4,
        fill: false,
      };
    });

    return { labels, datasets };
  }, [signals]);

  const cfg = INTENT_CONFIG.chartDefaults;
  const options = useMemo<ChartOptions<'line'>>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: { grid: { display: false }, ticks: { color: cfg.tickColor, font: { size: 10 }, maxTicksLimit: 12 }, border: { color: 'transparent' } },
      y: {
        grid: { color: cfg.gridColor },
        ticks: { color: cfg.tickColor, font: { size: 10 }, callback: (v) => fmtVolume(Number(v)) },
        border: { color: 'transparent' },
      },
    },
    plugins: {
      legend: { display: true, position: 'top', labels: { color: cfg.tickColor, boxWidth: 12, padding: 12, font: { size: 11 } } },
      tooltip: {
        backgroundColor: cfg.tooltipBg,
        borderColor: 'rgba(255,255,255,0.15)',
        borderWidth: 1,
        callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${fmtVolume(Number(ctx.raw))}` },
      },
    },
  }), [cfg]);

  return (
    <div className="chart-panel full cmp-panel">
      <div className="panel-hdr">
        <div>
          <div className="panel-title">Category Volume Trend</div>
          <div className="panel-desc">Monthly search intent volume per category · top 8 by volume</div>
        </div>
      </div>
      <div className="cat-rank-wrap cmp-chart-wrap">
        {chart
          ? <Line data={chart} options={options} />
          : <div style={{ padding: 24, color: '#95A8BC' }}>No trend data.</div>}
      </div>
    </div>
  );
}

// ── Main view ────────────────────────────────────────────────────
export default function CategoriesView() {
  const { signals, isLoading, error } = useFilteredSignals();
  const dim = useGroupDim(signals);

  if (isLoading) return <section id="view-categories" style={{ padding: 24 }}>Loading…</section>;
  if (error)     return <section id="view-categories" style={{ padding: 24 }}>Failed to load signals.</section>;

  return (
    <div id="view-categories">
      <DrillBar />

      {/* Row 1: Ranking */}
      <RankingChart signals={signals} dim={dim} />

      {/* Row 2: Intent Mix + Platform Mix */}
      <div className="charts-row cmp-row">
        <IntentMixChart   signals={signals} dim={dim} />
        <PlatformMixChart signals={signals} dim={dim} />
      </div>

      {/* Row 3: Momentum + Heatmap */}
      <div className="charts-row cmp-row">
        <MomentumMixChart signals={signals} dim={dim} />
        <MarketHeatmap    signals={signals} dim={dim} />
      </div>

      {/* Row 4: Category Volume Trend */}
      <CategoryTrendChart signals={signals} />
    </div>
  );
}
