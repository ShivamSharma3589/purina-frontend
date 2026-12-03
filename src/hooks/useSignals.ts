import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useFilters } from '../context/FilterContext';
import { applyFilters, type Signal } from '../lib/filters';

export interface SignalRow extends Signal {
  id?: string | number;
  volume?: number;
  delta?: number;
  relatedTerms?: string[];
  trend?: number[];
}

export interface SignalsEnvelope {
  source: string;
  signals: SignalRow[];
  page: { limit: number; offset: number; returned: number };
}

/**
 * Base fetch of /api/signals. Sends the currently-selected time window:
 *  - `months` when a preset period is active (1 / 3 / 6 / 12)
 *  - `start` + `end` when a custom date range is set in the header
 *
 * The backend is expected to honour whichever pair is provided. The returned
 * data is UNFILTERED by facet chips or user access — use
 * `useAccessibleSignals()` / `useFilteredSignals()` for that.
 */
export function useSignals() {
  const { period, customRange } = useFilters();
  return useQuery<SignalsEnvelope>({
    // customRange in the key so switching between preset / custom refetches
    queryKey: ['signals', period, customRange?.start ?? null, customRange?.end ?? null],
    queryFn: async () => {
      const params: Record<string, string | number> = { trends: 1 };
      if (customRange?.start && customRange?.end) {
        params.start = customRange.start;
        params.end   = customRange.end;
      } else {
        params.months = period;
      }
      return (await api.get('/api/signals', { params })).data;
    },
    staleTime: 5 * 60_000,
  });
}

/**
 * Signals restricted to the current user's brand / market access. Owners see
 * everything. An empty `me.brands` / `me.markets` list is treated as "no
 * restriction" for that dimension.
 */
export function useAccessibleSignals() {
  const q = useSignals();
  const { me } = useAuth();

  const signals = useMemo<SignalRow[]>(() => {
    const rows = q.data?.signals ?? [];
    // No access restrictions for owners or viewers TODO revert back to owner
    if (!me || me.role === 'viewer') return rows;

    const brandSet  = new Set(me.brands  ?? []);
    const marketSet = new Set(me.markets ?? []);
    const hasBrandScope  = brandSet.size  > 0;
    const hasMarketScope = marketSet.size > 0;
    if (!hasBrandScope && !hasMarketScope) return rows;

    return rows.filter((s) => {
      if (hasBrandScope  && (!s.brand   || !brandSet.has(s.brand)))    return false;
      if (hasMarketScope && (!s.country || !marketSet.has(s.country))) return false;
      return true;
    });
  }, [q.data, me]);

  return { ...q, signals };
}

/**
 * Same as `useAccessibleSignals()` but with the sidebar facet chips applied
 * on top. Every chart / view that displays signal data should prefer this
 * hook so both access scoping and facet filtering are guaranteed.
 */
export function useFilteredSignals() {
  const q = useAccessibleSignals();
  const { filters } = useFilters();
  const signals = useMemo(
    () => applyFilters(q.signals, filters) as SignalRow[],
    [q.signals, filters],
  );
  return { ...q, signals };
}
