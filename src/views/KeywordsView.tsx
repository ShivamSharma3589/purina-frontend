import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useFilteredSignals, type SignalRow } from '../hooks/useSignals';
import { fmtVolume, fmtDelta, platformColor } from '../lib/format';

// ── Column model
type ColumnKey =
  | 'keyword' | 'platform' | 'volume' | 'delta'
  | 'intentStage' | 'momentum' | 'trend'
  | 'country' | 'brand' | 'category';

interface ColumnDef {
  key: ColumnKey;
  label: string;
  visibleDefault: boolean;
  required?: boolean;
  sortable?: boolean;
  align?: 'right';
}

const COLUMNS: ColumnDef[] = [
  { key: 'keyword',     label: 'Keyword',      visibleDefault: true,  required: true, sortable: true  },
  { key: 'platform',    label: 'Platform',     visibleDefault: true,  sortable: true                  },
  { key: 'volume',      label: 'Volume',       visibleDefault: true,  sortable: true, align: 'right'  },
  { key: 'delta',       label: 'Change',       visibleDefault: true,  sortable: true, align: 'right'  },
  { key: 'intentStage', label: 'Intent Stage', visibleDefault: true,  sortable: true                  },
  { key: 'momentum',    label: 'Momentum',     visibleDefault: true,  sortable: true                  },
  { key: 'trend',       label: '12W Trend',    visibleDefault: true                                   },
  { key: 'country',     label: 'Market',       visibleDefault: true,  sortable: true                  },
  { key: 'brand',       label: 'Brand',        visibleDefault: false, sortable: true                  },
  { key: 'category',    label: 'Category',     visibleDefault: false, sortable: true                  },
];

type SortDir = 1 | -1;
interface SortState { col: ColumnKey; dir: SortDir; }

// ── Helpers ──────────────────────────────────────────────────────
function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

function safeStr(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

function matchesSearch(s: SignalRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    safeStr(s.keyword).toLowerCase().includes(needle)  ||
    safeStr(s.category).toLowerCase().includes(needle) ||
    safeStr(s.platform).toLowerCase().includes(needle) ||
    safeStr(s.country).toLowerCase().includes(needle)  ||
    safeStr(s.brand).toLowerCase().includes(needle)
  );
}

function compareRows(a: SignalRow, b: SignalRow, sort: SortState): number {
  const av = (a[sort.col] ?? '') as string | number;
  const bv = (b[sort.col] ?? '') as string | number;
  const aa = typeof av === 'string' ? av.toLowerCase() : av;
  const bb = typeof bv === 'string' ? bv.toLowerCase() : bv;
  if (aa < bb) return -sort.dir;
  if (aa > bb) return  sort.dir;
  return 0;
}

// ── Tiny SVG sparkline (last N trend points) ─────────────────────
function Sparkline({ points, positive }: { points: number[]; positive: boolean }) {
  if (!points.length) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  const W = 80, H = 24, PAD = 2;
  const data = points.slice(-8);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const stroke = positive ? '#059669' : '#DC2626';
  const step = data.length > 1 ? W / (data.length - 1) : 0;
  const d = data
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(H - ((v - min) / range) * (H - PAD * 2) - PAD).toFixed(1)}`)
    .join(' ');
  return (
    <svg width={W} height={H} role="img" aria-label="sparkline">
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

// ── CSV export ───────────────────────────────────────────────────
function escapeCsv(cell: string): string {
  if (/[",\n]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`;
  return cell;
}

function exportCsv(rows: SignalRow[], cols: ColumnDef[]) {
  const header = cols.map((c) => escapeCsv(c.label)).join(',');
  const body = rows
    .map((s) =>
      cols
        .map((c) => {
          switch (c.key) {
            case 'volume':      return escapeCsv(String(s.volume ?? 0));
            case 'delta':       return escapeCsv(fmtDelta(Number(s.delta ?? 0)));
            case 'trend':       return escapeCsv((s.trend ?? []).join(' '));
            case 'intentStage': return escapeCsv(cap(safeStr(s.intentStage)));
            case 'momentum':    return escapeCsv(cap(safeStr(s.momentum)));
            default:            return escapeCsv(safeStr(s[c.key as keyof SignalRow]));
          }
        })
        .join(','),
    )
    .join('\n');
  const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `keywords-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Cell renderer ────────────────────────────────────────────────
function Cell({ signal, col }: { signal: SignalRow; col: ColumnKey }) {
  const s = signal;
  switch (col) {
    case 'keyword':
      return <td className="kw-cell">{s.keyword}</td>;
    case 'platform':
      return (
        <td>
          <span className="badge badge-platform" style={{ background: platformColor(safeStr(s.platform)) }}>
            {s.platform}
          </span>
        </td>
      );
    case 'volume':
      return <td className="td-num">{fmtVolume(Number(s.volume ?? 0))}</td>;
    case 'delta': {
      const d = Number(s.delta ?? 0);
      return (
        <td className="td-num" style={{ color: d >= 0 ? '#059669' : '#DC2626' }}>
          {fmtDelta(d)}
        </td>
      );
    }
    case 'intentStage':
      return (
        <td>
          <span className={`badge badge-intent ${safeStr(s.intentStage)}`}>
            {cap(safeStr(s.intentStage))}
          </span>
        </td>
      );
    case 'momentum':
      return (
        <td>
          <span className={`badge badge-momentum ${safeStr(s.momentum)}`}>
            {cap(safeStr(s.momentum))}
          </span>
        </td>
      );
    case 'trend':
      return (
        <td className="sparkline-cell">
          <Sparkline points={s.trend ?? []} positive={Number(s.delta ?? 0) >= 0} />
        </td>
      );
    case 'country':
      return <td>{s.country}</td>;
    case 'brand':
      return <td>{s.brand || '—'}</td>;
    case 'category':
      return <td>{s.category}</td>;
    default:
      return <td>—</td>;
  }
}

// ── Column picker (closes on outside click) ──────────────────────
function ColumnPicker({
  visible, onToggle,
}: {
  visible: Record<ColumnKey, boolean>;
  onToggle: (key: ColumnKey, next: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', onDoc, { capture: true });
    return () => document.removeEventListener('click', onDoc, { capture: true });
  }, [open]);

  return (
    <div className="col-picker-wrap" id="col-picker-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`col-picker-btn${open ? ' active' : ''}`}
        id="col-picker-btn"
        onClick={() => setOpen((v) => !v)}
      >
        &#9638; Columns &#8964;
      </button>
      <div className={`col-picker-dropdown${open ? ' open' : ''}`} id="col-picker-dropdown">
        {COLUMNS.map((c) => (
          <label key={c.key} className={`col-pick-opt${c.required ? ' col-pick-required' : ''}`}>
            <input
              type="checkbox"
              checked={visible[c.key]}
              disabled={c.required}
              onChange={(e) => onToggle(c.key, e.target.checked)}
            />
            {c.label}
          </label>
        ))}
      </div>
    </div>
  );
}

// ── Main view ────────────────────────────────────────────────────
export default function KeywordsView() {
  const { signals, isLoading, isError } = useFilteredSignals();

  const [search, setSearch] = useState('');
  const [sort, setSort]     = useState<SortState>({ col: 'volume', dir: -1 });
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [visible, setVisible] = useState<Record<ColumnKey, boolean>>(() =>
    Object.fromEntries(COLUMNS.map((c) => [c.key, c.visibleDefault])) as Record<ColumnKey, boolean>,
  );

  const visibleCols = useMemo(() => COLUMNS.filter((c) => visible[c.key]), [visible]);

  // Search + sort
  const filtered = useMemo(() => {
    const list = signals.filter((s) => matchesSearch(s, search));
    list.sort((a, b) => compareRows(a, b, sort));
    return list;
  }, [signals, search, sort]);

  // Group by category, ordered by total volume desc
  const groups = useMemo(() => {
    const map = new Map<string, SignalRow[]>();
    for (const s of filtered) {
      const cat = safeStr(s.category) || 'Uncategorized';
      const arr = map.get(cat);
      if (arr) arr.push(s);
      else map.set(cat, [s]);
    }
    return Array.from(map.entries()).sort(
      ([, a], [, b]) =>
        b.reduce((t, s) => t + Number(s.volume ?? 0), 0) -
        a.reduce((t, s) => t + Number(s.volume ?? 0), 0),
    );
  }, [filtered]);

  const handleSortClick = (col: ColumnKey) => {
    const def = COLUMNS.find((c) => c.key === col);
    if (!def?.sortable) return;
    setSort((prev) => (prev.col === col ? { col, dir: (prev.dir * -1) as SortDir } : { col, dir: -1 }));
  };

  const toggleCategory = (cat: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleColumn = (key: ColumnKey, next: boolean) => {
    setVisible((prev) => ({ ...prev, [key]: next }));
  };

  if (isLoading) return <section id="view-keywords"><div className="fg-empty">Loading signals…</div></section>;
  if (isError)   return <section id="view-keywords"><div className="fg-empty">Failed to load signals.</div></section>;

  const colCount = visibleCols.length;
  const sortIcon = (key: ColumnKey) => (sort.col === key ? (sort.dir === 1 ? '↑' : '↓') : '⇅');

  return (
    <section id="view-keywords">
      <div className="chart-panel full" id="panel-table">
        <div className="panel-hdr">
          <div>
            <div className="panel-title">Keyword Intelligence</div>
            <div className="panel-desc">Full signal database with trend analysis</div>
          </div>
          <div className="table-toolbar">
            <input
              type="search"
              id="kw-search"
              className="kw-search"
              placeholder="🔍 Search keywords, categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <ColumnPicker visible={visible} onToggle={toggleColumn} />
            <button
              type="button"
              className="export-btn"
              onClick={() => exportCsv(filtered, visibleCols)}
            >
              ↓ Export CSV
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table id="kw-table">
            <thead>
              <tr>
                {visibleCols.map((c) => (
                  <th
                    key={c.key}
                    data-col={c.sortable ? c.key : undefined}
                    className={[
                      c.align === 'right' ? 'num-col' : '',
                      c.sortable && sort.col === c.key ? 'sorted' : '',
                    ].filter(Boolean).join(' ') || undefined}
                    onClick={c.sortable ? () => handleSortClick(c.key) : undefined}
                    style={c.sortable ? { cursor: 'pointer' } : undefined}
                  >
                    {c.label}
                    {c.sortable && <span className="sort-icon"> {sortIcon(c.key)}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody id="kw-tbody">
              {groups.map(([cat, rows]) => {
                const isCollapsed = collapsed.has(cat);
                const catVol = rows.reduce((t, s) => t + Number(s.volume ?? 0), 0);
                return (
                  <Fragment key={`grp-${cat}`}>
                    <tr
                      className={`cat-group-header${isCollapsed ? ' cat-collapsed' : ''}`}
                      onClick={() => toggleCategory(cat)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td colSpan={colCount}>
                        <span className="cat-chevron">⌄</span>
                        <span className="cat-name">{cat}</span>
                        <span className="cat-count">{rows.length} signal{rows.length !== 1 ? 's' : ''}</span>
                        <span className="cat-vol">{fmtVolume(catVol)}</span>
                      </td>
                    </tr>
                    {!isCollapsed && rows.map((s) => (
                      <tr key={`row-${s.id ?? `${cat}-${s.keyword}`}`} className="cat-kw-row" data-cat={cat}>
                        {visibleCols.map((c) => (
                          <Cell key={c.key} signal={s} col={c.key} />
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

