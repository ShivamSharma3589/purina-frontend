import { useMemo, useState } from 'react';
import { INTENT_CONFIG, type PlatformKey, type IntentStage, type Momentum } from '../../config/intentConfig';
import { useAccessibleSignals } from '../../hooks/useSignals';
import { useFilters } from '../../context/FilterContext';
import FilterGroup from '../filters/FilterGroup';
import FilterChip from '../filters/FilterChip';
import TagSearch from '../filters/TagSearch';

const BRAND_TYPES: { value: string; label: string; dot: string }[] = [
  { value: 'brand',      label: 'Nestlé Brand', dot: '#001B3D' },
  { value: 'non-brand',  label: 'Non-Brand',    dot: '#6B7A8D' },
  { value: 'competitor', label: 'Competitor',   dot: '#E53E3E' },
];

function uniqueSorted(values: (string | undefined)[]): string[] {
  const set = new Set<string>();
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) set.add(v);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export default function Sidebar() {
  const allPlatforms = Object.entries(INTENT_CONFIG.platforms) as [PlatformKey, { color: string }][];
  const stages       = Object.entries(INTENT_CONFIG.intentStages) as [IntentStage, { color: string; label: string }][];
  const moments      = Object.entries(INTENT_CONFIG.momentum)     as [Momentum,     { color: string; label: string }][];
  const [collapsed, setCollapsed] = useState(false);

  // Signals already scoped to the user's brand / market access.
  const { signals } = useAccessibleSignals();
  const { filters } = useFilters();

  // Facet option lists derived from accessible signals only.
  const platforms = useMemo(() => {
    const present = new Set(signals.map((s) => s.platform).filter(Boolean) as string[]);
    return allPlatforms.filter(([key]) => present.has(key));
  }, [allPlatforms, signals]);

  const brands  = useMemo(() => uniqueSorted(signals.map((s) => s.brand)),   [signals]);
  const markets = useMemo(() => uniqueSorted(signals.map((s) => s.country)), [signals]);

  // Categories are gated by the currently-selected Brand chips. When no
  // brand chip is active, show every category available to the user.
  const categories = useMemo(() => {
    const brandFilter = filters.brand;
    const source = brandFilter.length
      ? signals.filter((s) => s.brand && brandFilter.includes(s.brand))
      : signals;
    return uniqueSorted(source.map((s) => s.category));
  }, [signals, filters.brand]);

  return (
    <aside id="sidebar" className={collapsed ? 'collapsed' : undefined}>
      <div className="sidebar-toggle-row">
        <img
          src="/images/wpp_media_logo.png"
          alt="WPP Media"
          className="sidebar-wpp-logo"
        />
        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg
            id="sidebar-chevron"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transform: collapsed ? 'rotate(180deg)' : undefined }}
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      <div className="sidebar-inner">
        <nav className="filter-nav">
          <FilterGroup label="Platform">
            {platforms.length === 0 ? (
              <div className="fg-empty">No platforms available</div>
            ) : (
              platforms.map(([key, def]) => (
                <FilterChip key={key} facet="platform" value={key} label={key} dot={def.color} />
              ))
            )}
          </FilterGroup>

          <FilterGroup label="Brand" defaultOpen={false}>
            {brands.length === 0 ? (
              <div className="fg-empty">No brands available</div>
            ) : (
              brands.map((b) => (
                <FilterChip key={b} facet="brand" value={b} label={b} />
              ))
            )}
          </FilterGroup>

          <FilterGroup label="Intent Stage">
            {stages.map(([key, def]) => (
              <FilterChip key={key} facet="intent" value={key} label={def.label} dot={def.color} />
            ))}
          </FilterGroup>

          <FilterGroup label="Category" defaultOpen={false}>
            {categories.length === 0 ? (
              <div className="fg-empty">
                {filters.brand.length
                  ? 'No categories for the selected brand'
                  : 'No categories available'}
              </div>
            ) : (
              categories.map((c) => (
                <FilterChip key={c} facet="category" value={c} label={c} />
              ))
            )}
          </FilterGroup>

          <FilterGroup label="Market" defaultOpen={false}>
            {markets.length === 0 ? (
              <div className="fg-empty">No markets available</div>
            ) : (
              markets.map((m) => (
                <FilterChip key={m} facet="market" value={m} label={m} />
              ))
            )}
          </FilterGroup>

          <FilterGroup label="Momentum">
            {moments.map(([key, def]) => (
              <FilterChip key={key} facet="momentum" value={key} label={def.label} dot={def.color} />
            ))}
          </FilterGroup>

          <FilterGroup label="Search Type" defaultOpen={false}>
            {BRAND_TYPES.map((t) => (
              <FilterChip key={t.value} facet="brandType" value={t.value} label={t.label} dot={t.dot} />
            ))}
          </FilterGroup>

          <FilterGroup label="Tags" defaultOpen={false}>
            <TagSearch />
          </FilterGroup>
        </nav>

        <div className="sidebar-footer">
          <div className="freshness-row">
            <span className="freshness-dot" id="freshness-dot" title="Data source status"></span>
            <span>Updated: <span id="data-date">May 2026</span></span>
          </div>
        </div>
      </div>
    </aside>
  );
}
