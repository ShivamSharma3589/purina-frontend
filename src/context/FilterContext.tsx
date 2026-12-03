
import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';

export type FacetKey =
  | 'platform' | 'brand' | 'brandType' | 'intent'
  | 'category' | 'subCategory' | 'market' | 'momentum' | 'tags';

export interface FilterState {
  period: 1 | 3 | 6 | 12;
  customRange?: { start: string; end: string };
  filters: Record<FacetKey, string[]>;
}

export type FilterAction =
  | { type: 'TOGGLE'; facet: FacetKey; value: string }
  | { type: 'CLEAR'; facet?: FacetKey }
  | { type: 'SET_PERIOD'; period: FilterState['period'] }
  | { type: 'SET_RANGE'; range?: FilterState['customRange'] };

const emptyFacets: FilterState['filters'] = {
  platform: [], brand: [], brandType: [], intent: [],
  category: [], subCategory: [], market: [], momentum: [], tags: [],
};

const initial: FilterState = { period: 1, filters: emptyFacets };

function reducer(s: FilterState, a: FilterAction): FilterState {
  switch (a.type) {
    case 'TOGGLE': {
      const cur = s.filters[a.facet];
      const next = cur.includes(a.value) ? cur.filter((v) => v !== a.value) : [...cur, a.value];
      return { ...s, filters: { ...s.filters, [a.facet]: next } };
    }
    case 'CLEAR':
      return a.facet
        ? { ...s, filters: { ...s.filters, [a.facet]: [] } }
        : { ...s, filters: emptyFacets };
    case 'SET_PERIOD': return { ...s, period: a.period };
    case 'SET_RANGE':  return { ...s, customRange: a.range };
  }
}

const StateCtx    = createContext<FilterState | null>(null);
const DispatchCtx = createContext<Dispatch<FilterAction> | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  // memoise so consumers reading state don't re-render unless state actually changes
  const value = useMemo(() => state, [state]);
  return (
    <DispatchCtx.Provider value={dispatch}>
      <StateCtx.Provider value={value}>{children}</StateCtx.Provider>
    </DispatchCtx.Provider>
  );
}

export function useFilters(): FilterState {
  const v = useContext(StateCtx);
  if (!v) throw new Error('useFilters must be used inside <FilterProvider>');
  return v;
}

export function useFilterDispatch(): Dispatch<FilterAction> {
  const v = useContext(DispatchCtx);
  if (!v) throw new Error('useFilterDispatch must be used inside <FilterProvider>');
  return v;
}