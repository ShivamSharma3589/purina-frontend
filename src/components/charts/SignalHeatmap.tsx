import { useMemo } from 'react';
import { fmtVolume } from '../../lib/format';
import type { SignalRow } from '../../hooks/useSignals';
import type { Mode } from '../panels/ModeToggle';

type RowKey = 'brand';
type ColKey = 'country' | 'platform';

interface Props {
  signals: SignalRow[];
  rowKey?: RowKey;
  colKey: ColKey;
  cols: readonly string[];
  mode: Mode;
}

interface Cell { vol: number; delta: number; count: number }

function lerpHex(c1: string, c2: string, t: number): string {
  const h = (c: string) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ] as const;
  const [r1, g1, b1] = h(c1);
  const [r2, g2, b2] = h(c2);
  return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)})`;
}

function volumeColor(t: number): string {
  if (t < 0.5) return lerpHex('#C8DCF0', '#4B9FFF', t * 2);
  return lerpHex('#4B9FFF', '#001B3D', (t - 0.5) * 2);
}

function deltaColor(delta: number, max: number): string {
  if (Math.abs(delta) < 0.5) return '#F0F4F8';
  const t = Math.min(Math.abs(delta) / max, 1);
  return delta > 0
    ? lerpHex('#D1FAE5', '#059669', t)
    : lerpHex('#FEE2E2', '#DC2626', t);
}

/**
 * Grid heatmap ported from `compare-view.js`. Rows are derived from
 * `rowKey` (currently only `brand` is used), columns come from the
 * caller. Rendered as flex divs to reuse the existing `.hm-*` CSS.
 */
export default function SignalHeatmap({
  signals, rowKey = 'brand', colKey, cols, mode,
}: Props) {
  const { rows, matrix, maxVol, maxDelta } = useMemo(() => {
    const rows = Array.from(new Set(
      signals.map(s => s[rowKey]).filter((r): r is string => !!r),
    )).sort();
    const matrix: Record<string, Record<string, Cell>> = {};
    let maxVol = 0;
    let maxDelta = 0;

    for (const row of rows) {
      matrix[row] = {};
      for (const col of cols) {
        const sigs = signals.filter(s =>
          s[rowKey] === row && (colKey === 'country' ? s.country === col : s.platform === col),
        );
        const vol   = sigs.reduce((a, s) => a + (Number(s.volume) || 0), 0);
        const delta = sigs.length
          ? sigs.reduce((a, s) => a + (Number(s.delta) || 0), 0) / sigs.length
          : 0;
        matrix[row][col] = { vol, delta, count: sigs.length };
        if (vol > maxVol) maxVol = vol;
        if (Math.abs(delta) > maxDelta) maxDelta = Math.abs(delta);
      }
    }
    return { rows, matrix, maxVol, maxDelta };
  }, [signals, rowKey, colKey, cols]);

  if (!rows.length) {
    return <div style={{ color: '#95A8BC', fontSize: 12 }}>No data.</div>;
  }

  return (
    <div className="hm-container">
      <div className="hm-table">
        <div className="hm-row hm-header-row">
          <div className="hm-corner" />
          {cols.map(c => <div key={c} className="hm-col-hdr">{c}</div>)}
        </div>
        {rows.map(row => (
          <div key={row} className="hm-row">
            <div className="hm-row-hdr" title={row}>{row}</div>
            {cols.map(col => {
              const d = matrix[row][col];
              if (!d || d.count === 0) {
                return <div key={col} className="hm-cell hm-cell-empty">—</div>;
              }
              const t   = mode === 'volume'
                ? Math.pow(d.vol / (maxVol || 1), 0.65)
                : 0;
              const bg  = mode === 'volume'
                ? volumeColor(t)
                : deltaColor(d.delta, maxDelta || 1);
              const txt = mode === 'volume' && t > 0.55 ? '#FFFFFF' : '#0D1F35';
              const val = mode === 'volume'
                ? fmtVolume(d.vol)
                : `${d.delta > 0 ? '+' : ''}${d.delta.toFixed(1)}%`;
              return (
                <div
                  key={col}
                  className="hm-cell"
                  style={{ background: bg, color: txt }}
                  title={`${row} · ${col}: ${val}`}
                >
                  <span className="hm-val">{val}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
