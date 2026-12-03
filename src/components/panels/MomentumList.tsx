import { useMemo } from 'react';
import { useSignalMomentum, type SignalMomentumRow } from '../../hooks/useDashboard';
import { platformColor } from '../../lib/format';

function fmtDelta(d: number): string {
  const sign = d >= 0 ? '+' : '';
  return `${sign}${d.toFixed(1)}%`;
}

export type MomentumMode = 'keyword' | 'category' | 'brand';

interface Props {
  kind: 'rising' | 'declining';
  mode?: MomentumMode;
  limit?: number;
}

interface AggRow {
  name: string;
  delta: number;
  count: number;
}

/** Aggregate signals by category or brand, mirroring `funnel.js::_buildMomentum`. */
function aggregate(
  rows: SignalMomentumRow[],
  key: 'category' | 'brand',
  kind: 'rising' | 'declining',
): AggRow[] {
  const acc = new Map<string, { sum: number; count: number }>();
  for (const r of rows) {
    const name = (r[key] as string | null) || '—';
    const entry = acc.get(name) ?? { sum: 0, count: 0 };
    entry.sum += r.delta_pct ?? 0;
    entry.count += 1;
    acc.set(name, entry);
  }
  const list: AggRow[] = Array.from(acc, ([name, v]) => ({
    name,
    delta: v.count ? v.sum / v.count : 0,
    count: v.count,
  }));
  const filtered = list.filter((r) => (kind === 'rising' ? r.delta > 0 : r.delta < 0));
  filtered.sort((a, b) => (kind === 'rising' ? b.delta - a.delta : a.delta - b.delta));
  return filtered;
}

export default function MomentumList({ kind, mode = 'keyword', limit = 8 }: Props) {
  const { data, isLoading, error } = useSignalMomentum();
  const rows = data?.rows ?? [];

  const keywordItems = useMemo<SignalMomentumRow[]>(() => {
    if (mode !== 'keyword') return [];
    return rows
      .filter((r) => r.momentum === kind)
      .sort((a, b) =>
        kind === 'rising'
          ? (b.delta_pct ?? 0) - (a.delta_pct ?? 0)
          : (a.delta_pct ?? 0) - (b.delta_pct ?? 0),
      )
      .slice(0, limit);
  }, [rows, mode, kind, limit]);

  const aggItems = useMemo<AggRow[]>(() => {
    if (mode === 'keyword') return [];
    return aggregate(rows, mode, kind).slice(0, limit);
  }, [rows, mode, kind, limit]);

  if (isLoading) return <div className="signal-row">Loading…</div>;
  if (error) return <div className="signal-row">Failed to load.</div>;

  if (mode === 'keyword') {
    if (!keywordItems.length) return <div className="signal-row">No data.</div>;
    return (
      <>
        {keywordItems.map((r) => {
          const platform = r.platform ?? '';
          const delta = r.delta_pct ?? 0;
          return (
            <div key={r.signal_id} className="signal-row">
              <div className="sr-keyword" title={r.keyword}>{r.keyword}</div>
              <div className="sr-platform" style={{ background: platformColor(platform) }}>
                {platform.slice(0, 2).toUpperCase()}
              </div>
              <div className={`sr-delta ${kind === 'rising' ? 'pos' : 'neg'}`}>
                {fmtDelta(delta)}
              </div>
            </div>
          );
        })}
      </>
    );
  }

  if (!aggItems.length) return <div className="signal-row">No data.</div>;
  return (
    <>
      {aggItems.map((r) => (
        <div key={`${mode}-${r.name}`} className="signal-row">
          <div className="sr-keyword" title={r.name}>{r.name}</div>
          <div
            className="sr-platform"
            style={{ background: 'var(--text-muted)', fontSize: 9 }}
          >
            {r.count}kw
          </div>
          <div className={`sr-delta ${kind === 'rising' ? 'pos' : 'neg'}`}>
            {fmtDelta(r.delta)}
          </div>
        </div>
      ))}
    </>
  );
}

export function MomentumCount({
  kind,
  mode = 'keyword',
}: {
  kind: 'rising' | 'declining';
  mode?: MomentumMode;
}) {
  const { data } = useSignalMomentum();
  const rows = data?.rows ?? [];
  const count =
    mode === 'keyword'
      ? rows.filter((r) => r.momentum === kind).length
      : aggregate(rows, mode, kind).length;
  return <>{count}</>;
}
